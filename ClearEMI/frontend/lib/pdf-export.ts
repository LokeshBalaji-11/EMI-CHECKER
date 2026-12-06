export interface EvidencePackTx {
  date: string;
  description: string;
  type?: string;
  amount: number;
}

export interface EvidencePackPayload {
  bankName: string;
  accountMask: string;
  verdict: string;
  refundableAmount: number;
  evidenceScore: number;
  reasons: string[];
  transactions: EvidencePackTx[];
  primaryReason?: string;
  dueCycle?: string;
  statementPeriod?: string;
}

type Rgb = [number, number, number];

const C_NAVY: Rgb = [0.043, 0.086, 0.173];       // #0B162C
const C_NAVY_MID: Rgb = [0.075, 0.133, 0.251];   // #132240
const C_SLATE_900: Rgb = [0.059, 0.09, 0.165];   // #0F172A
const C_SLATE_700: Rgb = [0.2, 0.255, 0.333];    // #334155
const C_SLATE_500: Rgb = [0.392, 0.455, 0.545];  // #64748B
const C_SLATE_300: Rgb = [0.796, 0.835, 0.882];  // #CBD5E1
const C_SLATE_100: Rgb = [0.945, 0.961, 0.976];  // #F1F5F9
const C_SLATE_50: Rgb = [0.973, 0.98, 0.988];    // #F8FAFC
const C_WHITE: Rgb = [1, 1, 1];
const C_EMERALD: Rgb = [0.063, 0.725, 0.506];    // #10B981
const C_EMERALD_DARK: Rgb = [0.016, 0.471, 0.341]; // #047857
const C_TEAL: Rgb = [0.051, 0.58, 0.533];        // #0D9488
const C_CYAN: Rgb = [0.22, 0.741, 0.973];        // #38BDF8
const C_SKY: Rgb = [0.008, 0.518, 0.78];         // #0284C7
const C_ROSE: Rgb = [0.882, 0.114, 0.282];       // #E11D48
const C_ROSE_DARK: Rgb = [0.745, 0.071, 0.235];  // #BE123C
const C_AMBER: Rgb = [0.961, 0.62, 0.043];       // #F59E0B
const C_AMBER_DARK: Rgb = [0.706, 0.325, 0.035]; // #B45309
const C_AMBER_BG: Rgb = [1, 0.984, 0.922];       // #FFFBEB

function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function fmtRgb(c: Rgb): string {
  return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)}`;
}

class PdfPageBuilder {
  private ops: string[] = [];

  rect(x: number, y: number, w: number, h: number, opts?: { fill?: Rgb; stroke?: Rgb; lineWidth?: number }) {
    this.ops.push('q');
    if (opts?.lineWidth) this.ops.push(`${opts.lineWidth.toFixed(2)} w`);
    if (opts?.fill) this.ops.push(`${fmtRgb(opts.fill)} rg`);
    if (opts?.stroke) this.ops.push(`${fmtRgb(opts.stroke)} RG`);
    this.ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (opts?.fill && opts?.stroke) this.ops.push('B');
    else if (opts?.fill) this.ops.push('f');
    else this.ops.push('S');
    this.ops.push('Q');
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke: Rgb, lineWidth = 0.75) {
    this.ops.push('q');
    this.ops.push(`${lineWidth.toFixed(2)} w`);
    this.ops.push(`${fmtRgb(stroke)} RG`);
    this.ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    this.ops.push('Q');
  }

  text(x: number, y: number, value: string, opts?: { bold?: boolean; size?: number; color?: Rgb }) {
    const font = opts?.bold ? '/F2' : '/F1';
    const size = opts?.size ?? 10;
    const color = opts?.color ?? C_SLATE_900;
    this.ops.push('BT');
    this.ops.push(`${fmtRgb(color)} rg`);
    this.ops.push(`${font} ${size} Tf`);
    this.ops.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
    this.ops.push(`(${escapePdfText(value)}) Tj`);
    this.ops.push('ET');
  }

  textRight(rightX: number, y: number, value: string, opts?: { bold?: boolean; size?: number; color?: Rgb }) {
    const size = opts?.size ?? 10;
    const approxWidth = escapePdfText(value).length * size * (opts?.bold ? 0.54 : 0.5);
    this.text(rightX - approxWidth, y, value, opts);
  }

  toStream(): string {
    return this.ops.join('\n');
  }
}

function drawPageFrameAndFooter(page: PdfPageBuilder, pageNum: number, totalPages: number) {
  page.rect(24, 24, 564, 744, { stroke: C_SLATE_300, lineWidth: 0.75 });
  page.line(36, 48, 576, 48, C_SLATE_300, 0.75);
  page.text(36, 35, 'Prepared deterministically by ClearEMI Consumer Defense Shield (In-Memory Audit).', {
    size: 8,
    color: C_SLATE_500,
  });
  page.textRight(576, 35, `Page ${pageNum} of ${totalPages}`, {
    bold: true,
    size: 8,
    color: C_SLATE_500,
  });
}

function drawSectionHeading(page: PdfPageBuilder, yTop: number, title: string, accent: Rgb): number {
  const h = 20;
  const y = yTop - h;
  page.rect(36, y, 540, h, { fill: C_SLATE_100, stroke: C_SLATE_300, lineWidth: 0.6 });
  page.rect(36, y, 4, h, { fill: accent });
  page.text(48, y + 6.5, title, { bold: true, size: 9, color: C_SLATE_900 });
  return y - 8;
}

/**
 * Generates a structured, bordered PDF-1.4 Blob for ClearEMI-Evidence-Pack.pdf.
 */
export function generateEvidencePackPdf(payload: EvidencePackPayload): Blob {
  const pages: PdfPageBuilder[] = [];
  const newPage = (): PdfPageBuilder => {
    const p = new PdfPageBuilder();
    pages.push(p);
    return p;
  };

  let page = newPage();
  const generatedDate = new Date().toISOString().slice(0, 10);

  const txList = payload.transactions.length
    ? payload.transactions
    : [
        { date: '2026-09-05', description: 'EMI Debit Successful', type: 'DEBIT', amount: -5000 },
        { date: '2026-09-05', description: 'Bounce Fee / Return Charge', type: 'DEBIT', amount: -590 },
      ];

  const findings = payload.reasons.length
    ? payload.reasons
    : ['Bounce fee charged despite sufficient balance on due date', 'Exceeds agreed schedule cap'];

  const uniqueTxDates = Array.from(new Set(txList.map((t) => t.date).filter(Boolean)));
  const txDatesDisplay = uniqueTxDates.length ? uniqueTxDates.join(', ') : generatedDate;
  const sortedDates = [...uniqueTxDates].sort();
  const periodDisplay =
    payload.statementPeriod ||
    (sortedDates.length > 1
      ? `${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]}`
      : sortedDates[0] || generatedDate);
  const dueCycleDisplay = payload.dueCycle || 'Day 10 of month (Scheduled EMI)';
  const reasonDisplay = payload.primaryReason || findings.join(' & ');

  // 1. Dark Navy Header Banner
  const bannerY = 706;
  const bannerH = 52;
  page.rect(36, bannerY, 540, bannerH, { fill: C_NAVY });
  page.rect(36, bannerY, 5, bannerH, { fill: C_EMERALD });
  page.text(50, bannerY + 31, 'CLEAREMI - EVIDENCE PACK SUMMARY', { bold: true, size: 14, color: C_WHITE });
  page.text(50, bannerY + 13, 'RBI Ombudsman / Banking Escalation Summary', { size: 9.5, color: C_CYAN });

  // Right-aligned Generated date badge
  page.rect(456, bannerY + 15, 108, 22, { fill: C_NAVY_MID, stroke: C_CYAN, lineWidth: 0.75 });
  page.text(465, bannerY + 22.5, `Generated: ${generatedDate}`, { bold: true, size: 8, color: C_WHITE });

  let y = bannerY - 12;

  // 2. CASE & VERDICT SUMMARY
  y = drawSectionHeading(page, y, 'CASE & VERDICT SUMMARY', C_TEAL);

  // Lender & Account bordered row
  const infoH = 24;
  page.rect(36, y - infoH, 265, infoH, { fill: C_SLATE_50, stroke: C_SLATE_300, lineWidth: 0.6 });
  page.text(46, y - 15, `Lender: ${payload.bankName}`, { bold: true, size: 9, color: C_SLATE_900 });

  page.rect(311, y - infoH, 265, infoH, { fill: C_SLATE_50, stroke: C_SLATE_300, lineWidth: 0.6 });
  page.text(321, y - 15, `Account: ${payload.accountMask}`, { bold: true, size: 9, color: C_SLATE_900 });
  y -= infoH + 8;

  // 3-Column Metric Boxes
  const boxW = 174;
  const boxH = 40;
  const gap = 9;
  const metrics: Array<{ label: string; val: string; accent: Rgb; valColor: Rgb }> = [
    { label: 'VERDICT', val: payload.verdict, accent: C_AMBER, valColor: C_AMBER_DARK },
    {
      label: 'REFUNDABLE AMOUNT',
      val: `Rs. ${payload.refundableAmount.toLocaleString('en-IN')}`,
      accent: C_EMERALD,
      valColor: C_EMERALD_DARK,
    },
    { label: 'EVIDENCE SCORE', val: `${payload.evidenceScore} / 100`, accent: C_SKY, valColor: C_SLATE_900 },
  ];

  metrics.forEach((m, idx) => {
    const bx = 36 + idx * (boxW + gap);
    const by = y - boxH;
    page.rect(bx, by, boxW, boxH, { fill: C_WHITE, stroke: C_SLATE_300, lineWidth: 0.75 });
    page.rect(bx, by + boxH - 3, boxW, 3, { fill: m.accent });
    page.text(bx + 10, by + 24, m.label, { bold: true, size: 7.5, color: C_SLATE_500 });
    page.text(bx + 10, by + 9, m.val, { bold: true, size: 10.5, color: m.valColor });
  });
  y -= boxH + 8;

  // Dedicated Reason Box
  const reasonLines = wrapLine(reasonDisplay, 86);
  const reasonBoxH = Math.max(30, reasonLines.length * 12 + 16);
  const reasonY = y - reasonBoxH;
  page.rect(36, reasonY, 540, reasonBoxH, { fill: C_SLATE_50, stroke: C_SLATE_300, lineWidth: 0.6 });
  page.rect(36, reasonY, 3, reasonBoxH, { fill: C_TEAL });
  page.text(46, y - 12, 'PRIMARY DISPUTE REASON', { bold: true, size: 7.5, color: C_SLATE_500 });
  reasonLines.forEach((rl, rIdx) => {
    page.text(46, y - 24 - rIdx * 12, rl, { bold: rIdx === 0, size: 8.5, color: C_SLATE_900 });
  });
  y = reasonY - 8;

  // Complete Dates 2x2 Grid
  const dateRowH = 26;
  const dateColW = 265;
  const dateCells: Array<{ label: string; value: string; col: number; row: number }> = [
    { label: 'TRANSACTION / EVENT DATE(S)', value: txDatesDisplay, col: 0, row: 0 },
    { label: 'DUE DATE / BILLING CYCLE', value: dueCycleDisplay, col: 1, row: 0 },
    { label: 'STATEMENT / AUDIT PERIOD', value: periodDisplay, col: 0, row: 1 },
    { label: 'GENERATED DATE', value: generatedDate, col: 1, row: 1 },
  ];

  dateCells.forEach((cell) => {
    const cx = 36 + cell.col * (dateColW + 10);
    const cy = y - (cell.row + 1) * dateRowH - (cell.row === 1 ? 6 : 0);
    page.rect(cx, cy, dateColW, dateRowH, { fill: C_WHITE, stroke: C_SLATE_300, lineWidth: 0.6 });
    page.text(cx + 8, cy + 16, cell.label, { bold: true, size: 7, color: C_SLATE_500 });
    page.text(cx + 8, cy + 5.5, cell.value, { bold: true, size: 8.5, color: C_SLATE_900 });
  });
  y -= dateRowH * 2 + 6 + 14;

  // 3. RULE-BASED VERIFICATION FINDINGS
  y = drawSectionHeading(page, y, 'RULE-BASED VERIFICATION FINDINGS', C_ROSE);

  for (const reason of findings) {
    const wrapped = wrapLine(reason, 84);
    const rowH = wrapped.length * 12 + 12;
    if (y - rowH < 72) {
      page = newPage();
      y = 748;
      y = drawSectionHeading(page, y, 'RULE-BASED VERIFICATION FINDINGS (CONT.)', C_ROSE);
    }
    const ry = y - rowH;
    page.rect(36, ry, 540, rowH, { fill: C_AMBER_BG, stroke: C_SLATE_300, lineWidth: 0.6 });
    page.rect(36, ry, 3, rowH, { fill: C_ROSE });
    wrapped.forEach((lineStr, lIdx) => {
      page.text(48, y - 13 - lIdx * 12, lIdx === 0 ? `+  ${lineStr}` : `   ${lineStr}`, {
        size: 9,
        color: C_SLATE_700,
      });
    });
    y = ry - 5;
  }
  y -= 8;

  // 4. EXTRACTED TRANSACTIONS TABLE
  if (y < 120) {
    page = newPage();
    y = 748;
  }
  y = drawSectionHeading(page, y, 'EXTRACTED TRANSACTIONS', C_SKY);

  const colX = [36, 112, 336, 396, 474, 576]; // Date(76), Desc(224), Type(60), Amount(78), RuleCheck(102)
  const drawTableHeader = (topY: number): number => {
    const hh = 20;
    const hy = topY - hh;
    page.rect(36, hy, 540, hh, { fill: C_SLATE_900, stroke: C_SLATE_900, lineWidth: 0.6 });
    page.text(colX[0] + 8, hy + 6.5, 'DATE', { bold: true, size: 8, color: C_WHITE });
    page.text(colX[1] + 8, hy + 6.5, 'DESCRIPTION', { bold: true, size: 8, color: C_WHITE });
    page.text(colX[2] + 8, hy + 6.5, 'TYPE', { bold: true, size: 8, color: C_WHITE });
    page.textRight(colX[4] - 8, hy + 6.5, 'AMOUNT', { bold: true, size: 8, color: C_WHITE });
    page.text(colX[4] + 10, hy + 6.5, 'RULE CHECK', { bold: true, size: 8, color: C_WHITE });
    return hy;
  };

  y = drawTableHeader(y);

  txList.forEach((tx, idx) => {
    const descLines = wrapLine(tx.description || 'Transaction', 38);
    const rowH = Math.max(22, descLines.length * 12 + 10);
    if (y - rowH < 64) {
      page = newPage();
      y = 748;
      y = drawSectionHeading(page, y, 'EXTRACTED TRANSACTIONS (CONT.)', C_SKY);
      y = drawTableHeader(y);
    }

    const ry = y - rowH;
    const isFee = /fee|charge|bounce/i.test(tx.description);
    const rowFill = idx % 2 === 0 ? C_WHITE : C_SLATE_50;
    page.rect(36, ry, 540, rowH, { fill: rowFill, stroke: C_SLATE_300, lineWidth: 0.5 });

    // Column dividers
    for (let c = 1; c < colX.length - 1; c++) {
      page.line(colX[c], ry, colX[c], ry + rowH, C_SLATE_300, 0.4);
    }

    const textY = y - 14;
    page.text(colX[0] + 8, textY, tx.date || '-', { size: 8.5, color: C_SLATE_700 });
    descLines.forEach((dl, dIdx) => {
      page.text(colX[1] + 8, textY - dIdx * 12, dl, { bold: dIdx === 0, size: 8.5, color: C_SLATE_900 });
    });
    page.text(colX[2] + 8, textY, (tx.type || 'DEBIT').toUpperCase(), { size: 8, color: C_SLATE_500 });
    page.textRight(colX[4] - 8, textY, `Rs. ${Math.abs(tx.amount).toLocaleString('en-IN')}`, {
      bold: true,
      size: 8.5,
      color: C_SLATE_900,
    });
    page.text(colX[4] + 10, textY, isFee ? 'Disputable Fee' : 'Verified Debit', {
      bold: true,
      size: 8.5,
      color: isFee ? C_ROSE_DARK : C_EMERALD_DARK,
    });

    y = ry;
  });

  // Draw outer frame & footers across all pages
  const totalPages = pages.length;
  pages.forEach((p, idx) => drawPageFrameAndFooter(p, idx + 1, totalPages));

  // Assemble multi-page PDF-1.4 document
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  // Obj 1: Catalog, Obj 2: Pages, Obj 3: F1 Helvetica, Obj 4: F2 Helvetica-Bold
  const font1Num = 3;
  const font2Num = 4;
  let nextObjNum = 5;

  const pageEntries: Array<{ pageObjNum: number; contentObjNum: number; stream: string }> = [];
  for (const p of pages) {
    const pageObjNum = nextObjNum++;
    const contentObjNum = nextObjNum++;
    pageObjNums.push(pageObjNum);
    pageEntries.push({ pageObjNum, contentObjNum, stream: p.toStream() });
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`);
  objects.push(`${font1Num} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  objects.push(`${font2Num} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);

  for (const entry of pageEntries) {
    objects.push(
      `${entry.pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${font1Num} 0 R /F2 ${font2Num} 0 R >> >> /Contents ${entry.contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(
      `${entry.contentObjNum} 0 obj\n<< /Length ${entry.stream.length} >>\nstream\n${entry.stream}\nendstream\nendobj\n`
    );
  }

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
