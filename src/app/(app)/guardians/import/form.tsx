"use client";

import { useActionState } from "react";
import { importGuardiansAction, type ImportState } from "./actions";

const initial: ImportState = { imported: 0, skipped: 0, failed: 0, errors: [], done: false, dryRun: false };

export function GuardianImportForm() {
  const [state, action, pending] = useActionState(importGuardiansAction, initial);
  const downloadReport = () => {
    if (!state.reportCsv) return;
    const blob = new Blob([state.reportCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "guardian-import-errors.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">File (CSV or XLSX)</label><input type="file" name="file" accept=".csv,text/csv,.xlsx,.xls" className="block w-full text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or paste CSV</label><textarea name="csv" rows={8} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm font-mono" placeholder="name,phone,email,relationship,learnerAdmissionNo&#10;Jane Doe,0712345678,jane@example.com,Mother,ADM001" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-medium">Duplicate strategy</span><select name="duplicateStrategy" className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="update">Update existing</option><option value="skip">Skip existing</option></select></label>
          <label className="flex items-center gap-2 text-sm pt-6"><input type="checkbox" name="dryRun" value="1" /> Dry run (validate only)</label>
        </div>
        <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Importing..." : "Run import"}</button>
      </form>
      {state.done && (
        <div className={`rounded-xl border p-4 text-sm ${state.errors.length ? "border-warning/30 bg-warning/10" : "border-success/20 bg-success/10 text-success"}`}>
          <div className="font-medium">{state.dryRun ? "Dry run" : "Import"}: {state.imported} processed · {state.skipped} skipped · {state.errors.length} issue(s)</div>
          {state.errors.length > 0 && <div className="mt-2 flex gap-3"><button type="button" onClick={downloadReport} className="text-primary underline text-xs">Download error report (CSV)</button></div>}
          {state.errors.length > 0 && <ul className="mt-2 max-h-56 overflow-auto space-y-1 text-xs text-muted">{state.errors.map((e, i) => <li key={i}>Row {e.row || "?"}: {e.message}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}
