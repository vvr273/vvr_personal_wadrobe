import type { RecordData } from './data';

const DB_NAME = 'vvr-personal-app';
const DB_VERSION = 1;
let dbPromise: Promise<IDBDatabase> | undefined;

function openDb() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('records')) request.result.createObjectStore('records', { keyPath: 'id' }); };
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); dbPromise = undefined; }; resolve(request.result); };
    request.onerror = () => { dbPromise = undefined; reject(request.error); };
  });
  return dbPromise;
}

export async function allRecords(): Promise<RecordData[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction('records').objectStore('records').getAll();
    request.onsuccess = () => resolve(request.result as RecordData[]);
    request.onerror = () => reject(request.error);
  });
}

export async function saveRecord(record: RecordData) {
  return saveRecords([record]);
}

export async function saveRecords(records: RecordData[]) {
  return writeTransaction(store => records.forEach(record => store.put(record)));
}

// One transaction prevents a failed restore from partially replacing either module.
export async function mergeRecords(incoming: RecordData[]) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('records', 'readwrite');
    const store = tx.objectStore('records');
    const request = store.getAll();
    let reason: Error | undefined;
    request.onsuccess = () => {
      try {
        const existing = new Map<string, RecordData>(request.result.map((record: RecordData) => [record.id, record]));
        for (const record of incoming) {
          if (existing.has(record.id) && existing.get(record.id)!.kind !== record.kind) throw new Error('Backup IDs conflict with another module.');
          existing.set(record.id, record);
        }
        const total = [...existing.values()].filter(record => record.kind === 'expense').reduce((sum, record) => sum + BigInt(record.amountPaise), 0n);
        if (total > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Combined expense total is too large.');
        incoming.forEach(record => store.put(record));
      } catch (error) { reason = error instanceof Error ? error : new Error('Could not restore backup.'); tx.abort(); }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(reason || tx.error);
    tx.onabort = () => reject(reason || tx.error);
  });
}

export function announceDataChange() { window.dispatchEvent(new Event('vvr-data-changed')); }

export async function deleteRecord(id: string) {
  return writeTransaction(store => { store.delete(id); });
}

export async function replaceAll(records: RecordData[]) {
  return writeTransaction(store => { store.clear(); records.forEach(record => store.put(record)); });
}

async function writeTransaction(action: (store: IDBObjectStore) => void) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('records', 'readwrite');
    let reason: unknown;
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(reason || tx.error);
    tx.onabort = () => reject(reason || tx.error);
    try { action(tx.objectStore('records')); }
    catch (error) { reason = error; tx.abort(); }
  });
}
