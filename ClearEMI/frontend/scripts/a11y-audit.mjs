import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';

const FRONTEND_DIR = path.resolve(import.meta.dirname, '..');
const AXE_PATH = path.join(FRONTEND_DIR, 'node_modules', 'axe-core', 'axe.min.js');
const AXE_SOURCE = fs.readFileSync(AXE_PATH, 'utf8');

const PORT = 3005;
const CDP_PORT = 9229;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const ROUTES = [
  '/',
  '/app',
  '/app/account-blocked',
  '/app/case/demo-1',
  '/app/closed-loan',
  '/app/debits',
  '/app/fraud',
  '/app/history',
  '/app/new',
  '/app/tickets',
  '/app/tickets/demo-1',
  '/demo',
  '/demo/lender',
  '/get-started',
  '/judge-mode',
  '/safety',
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function waitForHttp(url, timeoutMs = 30000) {
  const start = Date.now();
  let lastErr = '';
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          res.resume();
          if (res.statusCode && res.statusCode < 500) resolve();
          else reject(new Error(`HTTP ${res.statusCode}`));
        });
        req.on('error', reject);
      });
      return;
    } catch (e) {
      lastErr = e.message;
    }
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${url} (${lastErr})`);
}

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No Chrome or Edge binary found');
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = new Map();
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.events.has(msg.method)) {
        for (const cb of this.events.get(msg.method)) cb(msg.params);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

async function main() {
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'clearemi-a11y-'));
  const nextBin = path.join(FRONTEND_DIR, 'node_modules', 'next', 'dist', 'bin', 'next');
  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: FRONTEND_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverErr = '';
  server.stderr.on('data', (d) => { serverErr += d.toString(); });
  server.on('exit', (code) => {
    if (code && code !== 0) console.error('Next server exited:', code, serverErr);
  });

  const chromePath = findChrome();
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      `--remote-debugging-port=${CDP_PORT}`,
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${tmpProfile}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    await waitForHttp(`${BASE_URL}/`);
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);

    const targets = await httpGetJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // Pre-seed sessionStorage so preloader doesn't block
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `try { sessionStorage.setItem('clearemi_preloaded', 'true'); localStorage.setItem('clear_emi_mock_mode', 'true'); } catch {}`,
    });

    const summary = [];
    let totalCritical = 0;
    let totalSerious = 0;
    let totalOverflow = 0;

    for (const route of ROUTES) {
      for (const vp of [
        { name: 'desktop', width: 1280, height: 800 },
        { name: 'mobile360', width: 360, height: 800 },
      ]) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.width < 600,
        });
        await cdp.send('Page.navigate', { url: `${BASE_URL}${route}` });
        await sleep(1200);

        const layoutMetrics = await cdp.evaluate(`(() => {
          const doc = document.documentElement;
          const body = document.body;
          const overflow = doc.scrollWidth > window.innerWidth;
          const overflowPx = doc.scrollWidth - window.innerWidth;
          const offenders = [];
          if (overflow) {
            for (const el of document.querySelectorAll('*')) {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.right > window.innerWidth + 1) {
                offenders.push({
                  tag: el.tagName.toLowerCase(),
                  cls: String(el.className || '').slice(0, 80),
                  right: Math.round(r.right),
                  width: Math.round(r.width),
                });
                if (offenders.length >= 5) break;
              }
            }
          }
          const h1 = document.querySelector('h1');
          const main = document.querySelector('main, [role="main"]');
          const skipLink = document.querySelector('a.skip-link, a[href="#main-content"]');
          const mainTarget = document.getElementById('main-content');
          const bodyFs = parseFloat(getComputedStyle(body).fontSize);
          return {
            overflow,
            overflowPx,
            offenders,
            hasH1: !!h1,
            hasMain: !!main,
            hasSkipLink: !!skipLink,
            hasMainTarget: !!mainTarget,
            bodyFontSize: bodyFs,
          };
        })()`);

        await cdp.evaluate(AXE_SOURCE);
        const axeResult = await cdp.evaluate(`(async () => {
          const res = await axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
          });
          return res.violations.map(v => ({
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.slice(0, 3).map(n => ({
              target: n.target.join(' '),
              failureSummary: n.failureSummary
            })),
            count: v.nodes.length
          }));
        })()`);

        const crit = axeResult.filter((v) => v.impact === 'critical');
        const ser = axeResult.filter((v) => v.impact === 'serious');
        totalCritical += crit.length;
        totalSerious += ser.length;
        if (vp.name === 'mobile360' && layoutMetrics.overflow) totalOverflow++;

        summary.push({
          route,
          viewport: vp.name,
          layoutMetrics,
          violations: axeResult,
        });
      }
    }

    console.log(JSON.stringify({ totalCritical, totalSerious, totalOverflow, summary }, null, 2));
    cdp.close();
  } finally {
    try {
      chrome.kill('SIGKILL');
    } catch {}
    try {
      server.kill('SIGKILL');
    } catch {}
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
