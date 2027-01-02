import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBObjectStore, indexedDB } from 'fake-indexeddb';
import { allRecords, deleteRecord, mergeRecords, replaceAll, saveRecords } from '../src/storage.ts';
import { parseBackup, backupContents } from '../src/backup.ts';
import type { Expense, ExpensePreferences } from '../src/features/expenses/model.ts';

Object.assign(globalThis, { indexedDB });
const clothing = { id: 'existing-shirt', kind: 'wardrobe' as const, name: 'Oxford', notes: 'Keep this record' };
const expense: Expense = { id: 'expense:one', kind: 'expense', amountPaise: 12345, occurredAt: '2027-01-01T10:00:00Z', account: 'kotak', category: 'Clothing', paidFor: 'Shirt', paymentApp: 'gpay', paidTo: '', place: '', notes: '', createdAt: '2027-01-01T10:00:00Z', updatedAt: '2027-01-01T10:00:00Z' };
const preferences: ExpensePreferences = { id: 'expense:preferences', kind: 'expense-preferences', account: 'kotak', paymentApp: 'gpay' };

test('existing v1 Wardrobe data, expenses, backups, and failures coexist safely', async t => {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('vvr-personal-app', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('records', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { const db = request.result; const tx = db.transaction('records', 'readwrite'); tx.objectStore('records').put(clothing); tx.oncomplete = () => { db.close(); resolve(); }; };
  });
  await t.test('opening the current store does not clear existing Wardrobe data', async () => { assert.deepEqual(await allRecords(), [clothing]); });
  await t.test('expense and preferences commit together without replacing clothing', async () => {
    await mergeRecords([expense, preferences]); const data = await allRecords();
    assert.equal(data.length, 3); assert.deepEqual(data.find(x => x.id === clothing.id), clothing); assert.deepEqual(data.find(x => x.id === preferences.id), preferences);
  });
  await t.test('an old Wardrobe backup preserves current expenses and preferences', async () => {
    await mergeRecords(parseBackup({ app: 'vvr-personal-app', records: [{ ...clothing, notes: 'Restored note' }] }));
    const data = await allRecords(); assert.equal(data.length, 3); assert.deepEqual(data.find(x => x.id === expense.id), expense); assert.equal(data.find(x => x.id === clothing.id)?.notes, 'Restored note');
  });
  await t.test('combined export/import round trip preserves every field', async () => {
    const original = await allRecords(); const restored = parseBackup(JSON.parse(backupContents(original)));
    await replaceAll([]); await mergeRecords(restored); assert.deepEqual(await allRecords(), original);
  });
  await t.test('a cross-module ID collision aborts the whole import', async () => {
    const original = await allRecords(); await assert.rejects(mergeRecords([{ ...expense, id: clothing.id }])); assert.deepEqual(await allRecords(), original);
  });
  await t.test('a simulated storage failure rolls back an expense and preference change', async () => {
    const original = await allRecords(); const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value: any, key?: IDBValidKey) { if (value.id === preferences.id) throw new DOMException('Storage is full', 'QuotaExceededError'); return put.call(this, value, key); };
    try { await assert.rejects(mergeRecords([{ ...expense, amountPaise: 999 }, preferences])); }
    finally { IDBObjectStore.prototype.put = put; }
    assert.deepEqual(await allRecords(), original);
  });
  await t.test('even synchronous serialization failure cannot clear existing records', async () => {
    const original = await allRecords(); await assert.rejects(replaceAll([{ id: 'bad', kind: 'wardrobe', bad: () => {} }])); assert.deepEqual(await allRecords(), original);
    await assert.rejects(saveRecords([{ id: 'new', kind: 'wardrobe' }, { id: 'bad', kind: 'wardrobe', bad: () => {} }])); assert.deepEqual(await allRecords(), original);
  });
  await t.test('deleting an expense leaves Wardrobe and preferences intact', async () => { await deleteRecord(expense.id); assert.deepEqual((await allRecords()).map(x => x.id).sort(), [preferences.id, clothing.id].sort()); });
});
