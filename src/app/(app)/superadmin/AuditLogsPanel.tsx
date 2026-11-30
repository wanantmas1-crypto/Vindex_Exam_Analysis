"use client";
import { useState } from "react";

type Log = { id: number; createdAt: Date | string; action: string; entity: string; entityId: string; schoolId: number | null };

export function AuditLogsPanel({ logs, schoolFilterId }: { logs: Log[]; schoolFilterId?: number | null }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const filtered = logs.filter((l) => {
    if (schoolFilterId && l.schoolId !== schoolFilterId) return false;
    if (filter && !l.action.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });
  return (
    <div className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">Audit logs</h2>
        <button onClick={() => setOpen((o) => !o)} className="rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-surface-alt">
          {open ? "Hide logs" : "Show logs"}
        </button>
      </div>
      {open && (
        <div className="mt-3">
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by action..." className="mb-3 h-10 w-full max-w-xs rounded-xl border border-border bg-bg px-3 text-sm" />
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead className="bg-bg/60 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">School ID</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log.id} className="border-t border-border">
                    <td className="px-4 py-3 text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3">{log.action}</td>
                    <td className="px-4 py-3 text-muted">{log.entity} {log.entityId}</td>
                    <td className="px-4 py-3 text-muted">{log.schoolId ?? "—"}</td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={4} className="px-4 py-6 text-muted">No logs match.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}