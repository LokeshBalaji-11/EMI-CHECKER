// IndexedDB storage layer for ClearEMI cases, loans, tickets, events, and settings with WebCrypto encryption and export/import.

const DB_NAME = "ClearEMIDB";
const DB_VERSION = 3;
const STORE_CASES = "cases";
const STORE_TICKETS = "tickets";
const STORE_EVENTS = "events";
const STORE_SETTINGS = "settings";
const STORE_CASE_DOCUMENTS = "case_documents";

export interface StoredCase {
  id: string;
  bankName: string;
  maskedAccount: string;
  verdict: string;
  recoverableAmount: number;
  evidenceScore: number;
  createdAt: string;
  data: any; // Masked case details
}

export interface StoredTicket {
  id: string;
  caseId: string;
  bankName: string;
  status: string;
  dueDate: string;
  createdAt: string;
  content: string;
  sentAt?: string | null;
  disputeType?: string;
  evidenceGrade?: string;
  refundAmount?: number;
  lastEventType?: string;
  lastReplyClassification?: string;
  refundVerified?: boolean;
  timeline?: TicketTimelineEntry[];
}

export interface TicketTimelineEntry {
  id: string;
  status: string;
  eventType: string;
  title: string;
  details?: string;
  createdAt: string;
}

export interface StoredEvent extends TicketTimelineEntry {
  ticketId: string;
}

export interface UserSettings {
  id: string;
  mockMode: boolean;
  encryptionEnabled: boolean;
  passphraseHash?: string;
}

// Helper for opening IndexedDB
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB not available"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_CASES)) {
        db.createObjectStore(STORE_CASES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_TICKETS)) {
        db.createObjectStore(STORE_TICKETS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_EVENTS)) {
        const eventStore = db.createObjectStore(STORE_EVENTS, { keyPath: "id" });
        eventStore.createIndex("ticketId", "ticketId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_CASE_DOCUMENTS)) {
        db.createObjectStore(STORE_CASE_DOCUMENTS, { keyPath: "id" });
      }
    };
  });
}

// WebCrypto Encryption helpers
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptData(data: any, passphrase?: string): Promise<string> {
  if (!passphrase) {
    return JSON.stringify({ encrypted: false, data });
  }
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const enc = new TextEncoder();
  const encoded = enc.encode(JSON.stringify(data));
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv.buffer as ArrayBuffer },
    key,
    encoded
  );

  const bundle = {
    encrypted: true,
    salt: Array.from(salt),
    iv: Array.from(iv),
    ciphertext: Array.from(new Uint8Array(ciphertext)),
  };
  return JSON.stringify(bundle);
}

export async function decryptData(storedStr: string, passphrase?: string): Promise<any> {
  const parsed = JSON.parse(storedStr);
  if (!parsed.encrypted) {
    return parsed.data;
  }
  if (!passphrase) {
    throw new Error("Passphrase required to decrypt stored data");
  }
  const salt = new Uint8Array(parsed.salt);
  const iv = new Uint8Array(parsed.iv);
  const ciphertext = new Uint8Array(parsed.ciphertext);
  const key = await deriveKey(passphrase, salt);
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv.buffer as ArrayBuffer },
    key,
    ciphertext
  );
  const dec = new TextDecoder();
  return JSON.parse(dec.decode(decrypted));
}

// DB Operations
export async function saveCase(caseItem: StoredCase, passphrase?: string, sourceDocument?: Blob | null): Promise<void> {
  const db = await openDB();
  const payload = await encryptData(caseItem, passphrase);
  return new Promise((resolve, reject) => {
    const stores = sourceDocument ? [STORE_CASES, STORE_CASE_DOCUMENTS] : [STORE_CASES];
    const tx = db.transaction(stores, "readwrite");
    tx.objectStore(STORE_CASES).put({ id: caseItem.id, payload });
    if (sourceDocument) tx.objectStore(STORE_CASE_DOCUMENTS).put({ id: caseItem.id, blob: sourceDocument, mimeType: sourceDocument.type || "application/pdf" });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Saving the local statement failed."));
  });
}

export async function getCaseDocument(id: string): Promise<Blob | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_CASE_DOCUMENTS, "readonly").objectStore(STORE_CASE_DOCUMENTS).get(id);
    req.onsuccess = () => resolve(req.result?.blob || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getCase(id: string, passphrase?: string): Promise<StoredCase | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CASES, "readonly");
    const store = tx.objectStore(STORE_CASES);
    const req = store.get(id);
    req.onsuccess = async () => {
      const res = req.result;
      if (!res) {
        resolve(null);
        return;
      }
      try {
        const decrypted = await decryptData(res.payload, passphrase);
        resolve(decrypted);
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAllCases(passphrase?: string): Promise<StoredCase[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CASES, "readonly");
    const store = tx.objectStore(STORE_CASES);
    const req = store.getAll();
    req.onsuccess = async () => {
      const items = req.result;
      try {
        const decryptedItems = await Promise.all(
          items.map(async (item) => await decryptData(item.payload, passphrase))
        );
        resolve(decryptedItems);
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveTicket(ticket: StoredTicket, passphrase?: string): Promise<void> {
  const db = await openDB();
  const payload = await encryptData(ticket, passphrase);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TICKETS, "readwrite");
    const store = tx.objectStore(STORE_TICKETS);
    const req = store.put({ id: ticket.id, payload });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getTicket(id: string, passphrase?: string): Promise<StoredTicket | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const store = db.transaction(STORE_TICKETS, "readonly").objectStore(STORE_TICKETS);
    const req = store.get(id);
    req.onsuccess = async () => {
      if (!req.result) {
        resolve(null);
        return;
      }
      try {
        resolve(await decryptData(req.result.payload, passphrase));
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAllTickets(passphrase?: string): Promise<StoredTicket[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TICKETS, "readonly");
    const store = tx.objectStore(STORE_TICKETS);
    const req = store.getAll();
    req.onsuccess = async () => {
      const items = req.result;
      try {
        const decryptedItems = await Promise.all(
          items.map(async (item) => await decryptData(item.payload, passphrase))
        );
        resolve(decryptedItems);
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveEvent(event: StoredEvent, passphrase?: string): Promise<void> {
  const db = await openDB();
  const payload = await encryptData(event, passphrase);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_EVENTS, "readwrite");
    const req = tx.objectStore(STORE_EVENTS).put({ id: event.id, ticketId: event.ticketId, payload });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getAllEvents(passphrase?: string): Promise<StoredEvent[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE_EVENTS, "readonly").objectStore(STORE_EVENTS).getAll();
    req.onsuccess = async () => {
      try {
        const items = await Promise.all(req.result.map((item: any) => decryptData(item.payload, passphrase)));
        resolve(items);
      } catch (err) {
        reject(err);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getEventsForTicket(ticketId: string, passphrase?: string): Promise<StoredEvent[]> {
  const all = await getAllEvents(passphrase);
  return all.filter((e) => e.ticketId === ticketId);
}

export async function deleteAllData(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_CASES, STORE_TICKETS, STORE_EVENTS, STORE_SETTINGS, STORE_CASE_DOCUMENTS], "readwrite");
    tx.objectStore(STORE_CASES).clear();
    tx.objectStore(STORE_TICKETS).clear();
    tx.objectStore(STORE_EVENTS).clear();
    tx.objectStore(STORE_SETTINGS).clear();
    tx.objectStore(STORE_CASE_DOCUMENTS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function exportBackup(passphrase?: string): Promise<string> {
  const cases = await getAllCases(passphrase);
  const tickets = await getAllTickets(passphrase);
  const events = await getAllEvents(passphrase);
  const backup = {
    version: 2,
    exportedAt: new Date().toISOString(),
    cases,
    tickets,
    events,
  };
  return JSON.stringify(backup, null, 2);
}

export async function importBackup(jsonStr: string, passphrase?: string): Promise<void> {
  const backup = JSON.parse(jsonStr);
  if (!backup.cases || !backup.tickets) {
    throw new Error("Invalid backup format");
  }
  for (const c of backup.cases) {
    await saveCase(c, passphrase);
  }
  for (const t of backup.tickets) {
    await saveTicket(t, passphrase);
  }
  if (Array.isArray(backup.events)) {
    for (const ev of backup.events) {
      await saveEvent(ev, passphrase);
    }
  }
}
