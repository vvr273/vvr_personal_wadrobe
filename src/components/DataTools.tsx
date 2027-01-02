import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { allRecords, announceDataChange, mergeRecords } from '../storage';
import { downloadBackup, parseBackup } from '../backup';

export default function DataTools() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const report = (text: string, failed = false) => { setMessage(text); setError(failed); };
  return <div className="personal-data-tools">
    <button type="button" disabled={busy} onClick={async () => {
      try { downloadBackup(await allRecords()); report('Backup downloaded.'); }
      catch { report('Could not read local data. Please try again.', true); }
    }}><Download size={17}/> Export backup</button>
    <label aria-disabled={busy}><Upload size={17}/> Import backup<input type="file" disabled={busy} accept="application/json,.json" onChange={async event => {
      const file = event.target.files?.[0]; event.target.value = '';
      if (!file) return;
      setBusy(true);
      try {
        const records = parseBackup(JSON.parse(await file.text()));
        if (!confirm(`Import ${records.length} records? Matching IDs will be updated; other Wardrobe and Expense Tracker records will be kept.`)) return;
        await mergeRecords(records); announceDataChange(); report('Backup imported.');
      } catch (error) { report(error instanceof Error ? error.message : 'Could not import the backup.', true); }
      finally { setBusy(false); }
    }}/></label>
    {message && <p role={error ? 'alert' : 'status'} className={error ? 'personal-error' : ''}>{message}</p>}
  </div>;
}
