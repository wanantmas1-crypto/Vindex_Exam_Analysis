"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addAssignmentAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
export function AssignmentForm({ teachers, classes, areas }: { teachers: any[]; classes: any[]; areas: any[] }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(addAssignmentAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-4">
      <div className="sm:col-span-4">{state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}{state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}</div>
      <select name="teacherId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Teacher</option>{teachers.map(t=><option key={t.userId} value={t.userId}>{t.user.firstName} {t.user.lastName}</option>)}</select>
      <select name="classGroupId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Class</option>{classes.map(c=><option key={c.id} value={c.id}>G{c.grade} {c.stream} ({c.academicYear.year})</option>)}</select>
      <select name="learningAreaId" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Learning Area</option>{areas.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Assign"}</button>
    </form>
  );
}
