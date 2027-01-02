import type { Kind, RecordData } from './data';
import { ACCOUNTS, PAYMENT_APPS, isExpense } from './features/expenses/model.ts';

const kinds: Kind[] = ['measurement', 'wishlist', 'outfit', 'wardrobe', 'lesson', 'topic', 'expense', 'expense-preferences'];
export function parseBackup(value: unknown): RecordData[] {
  if (!value || typeof value !== 'object') throw new Error('Choose a vvr backup file.');
  const backup = value as { app?: string; schemaVersion?: number; records?: unknown[] };
  if (backup.app && backup.app !== 'vvr-personal-app') throw new Error('This backup belongs to another app.');
  if (backup.schemaVersion !== undefined && backup.schemaVersion !== 2) throw new Error('This backup version is not supported.');
  if (!Array.isArray(backup.records)) throw new Error('The backup has no records.');
  const seen = new Set<string>();
  for (const value of backup.records) {
    if (!value || typeof value !== 'object') throw new Error('The backup contains an invalid record.');
    const record = value as RecordData;
    if (typeof record.id !== 'string' || !record.id || !kinds.includes(record.kind) || seen.has(record.id)) throw new Error('The backup contains invalid or duplicate record IDs.');
    seen.add(record.id);
    if (record.kind === 'expense' && !isExpense(record)) throw new Error('The backup contains an invalid expense.');
    if (record.kind === 'expense-preferences' && (record.id !== 'expense:preferences' || !ACCOUNTS.some(account => account.id === record.account) || !['', ...PAYMENT_APPS.map(app => app.id)].includes(record.paymentApp))) throw new Error('The backup contains invalid expense preferences.');
  }
  return backup.records as RecordData[];
}
export function backupContents(records: RecordData[]) {
  return JSON.stringify({ app: 'vvr-personal-app', schemaVersion: 2, exportedAt: new Date().toISOString(), records }, null, 2);
}
export function downloadBackup(records: RecordData[]) {
  const url = URL.createObjectURL(new Blob([backupContents(records)], { type: 'application/json' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = `vvr-personal-${new Date().toISOString().slice(0, 10)}.json`; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
