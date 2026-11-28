"use client";

import { useActionState } from "react";
import { importLearnersAction, type ImportState } from "./actions";

const initial: ImportState = { imported: 0, skipped: 0, failed: 0, errors: [], done: false, dryRun: false };

export function LearnerImportForm() {
  const [state, action, pending] = useActionState(importLearnersAction, initial);
  const downloadReport = () => {
    if (!state.reportCsv) return;
    const blob = new Blob([state.reportCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "learner-import-errors.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">File (CSV or XLSX)</label><input type="file" name="file" accept=".csv,text/csv,.xlsx,.xls" className="block w-full text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or paste CSV</label><textarea name="csv" rows={8} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm font-mono" placeholder="admissionNo,surname,firstName,lastName,gender,grade,stream,year&#10;ADM001,Doe,Jane,,F,7,East,2026" /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-medium">Duplicate strategy</span><select name="duplicateStrategy" className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="update">Update existing</option><option value="skip">Skip existing</option></select></label>
          <div className="text-xs text-muted pt-6">Preview first to catch errors, then import.</div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button disabled={pending} name="intent" value="preview" className="h-11 rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt disabled:opacity-60">{pending ? "Working..." : "Preview (dry run)"}</button>
          <button disabled={pending} name="intent" value="commit" className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Working..." : "Import now"}</button>
        </div>
      </form>
      {state.done && (
        <div className={`rounded-xl border p-4 text-sm ${state.errors.length ? "border-warning/30 bg-warning/10" : "border-success/20 bg-success/10 text-success"}`}>
          <div className="font-medium">{state.dryRun ? "Dry run" : "Import"}: {state.imported} processed · {state.skipped} skipped · {state.errors.length} issue(s)</div>
          {state.errors.length > 0 && <div className="mt-2"><button type="button" onClick={downloadReport} className="text-primary underline text-xs">Download error report (CSV)</button></div>}
          {state.previewRows && state.previewRows.length > 0 && <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[700px] text-xs"><thead className="text-left text-muted"><tr><th className="px-2 py-1">Row</th><th className="px-2 py-1">Adm</th><th className="px-2 py-1">Name</th><th className="px-2 py-1">Class</th><th className="px-2 py-1">Status</th><th className="px-2 py-1">Message</th></tr></thead><tbody>{state.previewRows.map((r,i)=><tr key={i} className="border-t border-border/60"><td className="px-2 py-1">{r.row}</td><td className="px-2 py-1">{r.admissionNo}</td><td className="px-2 py-1">{r.name}</td><td className="px-2 py-1">{[r.grade,r.stream,r.year].filter(Boolean).join(" ")}</td><td className="px-2 py-1 capitalize">{r.status}</td><td className="px-2 py-1 text-muted">{r.message||""}</td></tr>)}</tbody></table></div>}
        </div>
      )}
    </div>
  );
}
