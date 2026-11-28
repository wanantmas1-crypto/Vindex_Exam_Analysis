"use client";

import { useActionState } from "react";
import { importLearnersAction, type ImportState } from "./actions";

const initial: ImportState = { imported: 0, failed: 0, errors: [], done: false };

export function LearnerImportForm() {
  const [state, action, pending] = useActionState(importLearnersAction, initial);
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">File (CSV or XLSX)</label><input type="file" name="file" accept=".csv,text/csv,.xlsx,.xls" className="block w-full text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or paste CSV</label><textarea name="csv" rows={8} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm font-mono" placeholder="admissionNo,surname,firstName,lastName,gender&#10;ADM001,Doe,Jane,,F" /></div>
        <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Importing..." : "Import learners"}</button>
      </form>
      {state.done && (
        <div className={`rounded-xl border p-4 text-sm ${state.errors.length ? "border-warning/30 bg-warning/10" : "border-success/20 bg-success/10 text-success"}`}>
          <div className="font-medium">Imported: {state.imported} · Issues: {state.errors.length}</div>
          {state.errors.length > 0 && <ul className="mt-2 max-h-56 overflow-auto space-y-1 text-xs text-muted">{state.errors.map((e, i) => <li key={i}>Row {e.row || "?"}: {e.message}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}
