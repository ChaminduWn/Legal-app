import { downloadDatabaseBackup, restoreDatabaseBackup } from "../../api/admin.js";
import { useRef, useState } from "react";
import { showToast } from "../ToastHost.jsx";

const button = "rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-50";

export default function BackupControls() {
  const picker = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function download() {
    setBusy(true); setMessage(""); setError(false);
    try {
      const blob = await downloadDatabaseBackup();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `neethi-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Backup downloaded. Keep a copy somewhere separate from this server.");
      showToast("Backup downloaded.");
    } catch (e) { setError(true); setMessage(e.message); showToast(e.message, "error"); }
    finally { setBusy(false); }
  }

  async function restore(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!window.confirm("Restore this backup? It will replace the current PostgreSQL database with the saved data. Download a backup of the current data first if you may need it.")) return;
    setBusy(true); setMessage(""); setError(false);
    try {
      const result = await restoreDatabaseBackup(file);
      setMessage(`Restore complete. ${result.original_files} original files are available. Reloading…`);
      showToast("Backup restored successfully.");
      window.setTimeout(() => location.reload(), 1200);
    } catch (e) { setError(true); setMessage(e.message); showToast(e.message, "error"); }
    finally { setBusy(false); }
  }

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-slate-950">Database backup</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">A ZIP with the PostgreSQL review and publication data, plus the original PDF and page files.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={`${button} bg-blue-700 text-white hover:bg-blue-800`} disabled={busy} onClick={download}>{busy ? "Please wait…" : "Download backup"}</button>
          <button className={`${button} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`} disabled={busy} onClick={() => picker.current?.click()}>Restore backup</button>
          <input ref={picker} className="hidden" type="file" accept=".zip,application/zip" onChange={restore} />
        </div>
      </div>
      {message && (
        <p role={error ? "alert" : "status"} className={`mt-4 rounded-md border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-blue-200 bg-blue-50 text-blue-800"}`}>{message}</p>
      )}
      <p className="mt-3 text-xs text-slate-500">Restore replaces the active database. Keep downloaded backups on a separate device or cloud drive.</p>
    </section>
  );
}
