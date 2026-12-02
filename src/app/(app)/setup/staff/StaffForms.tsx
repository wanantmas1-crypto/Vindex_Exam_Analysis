"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addStaffAction, addStaffInviteAction, resetPasswordAction, toggleStaffAction, type StaffState } from "./actions";

const init: StaffState = { ok: false };

function Msg({ state }: { state: StaffState }) {
  if (state.error) return <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>;
  if (state.message) return <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>;
  return null;
}

export function AddStaffForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(addStaffAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-6">
      <div className="sm:col-span-6"><Msg state={state} /></div>
      <select name="title" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Title</option><option value="Mr">Mr</option><option value="Mrs">Mrs</option><option value="Miss">Miss</option><option value="Rev">Rev</option><option value="Dr">Dr</option></select>
      <input name="firstName" placeholder="First name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
      <input name="lastName" placeholder="Last name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
      <div><input name="email" type="email" placeholder="Email" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{state.fieldErrors.email}</p>}</div>
      <select name="role" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="teacher">Teacher</option><option value="admin">Admin</option></select>
      <div><input name="password" placeholder="Password" defaultValue="Vindex@1234" className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.password && <p className="mt-1 text-xs text-danger">{state.fieldErrors.password}</p>}</div>
      <button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:col-span-6 disabled:opacity-60">{pending ? "Saving..." : "Add / update staff"}</button>
    </form>
  );
}

export function ResetStaffPasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(resetPasswordAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-4 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-3">
      <div className="sm:col-span-3"><Msg state={state} /></div>
      <div><input name="email" type="email" placeholder="Staff email" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{state.fieldErrors.email}</p>}</div>
      <div><input name="password" type="password" placeholder="New password" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.password && <p className="mt-1 text-xs text-danger">{state.fieldErrors.password}</p>}</div>
      <button disabled={pending} className="h-10 rounded-xl border border-border bg-bg/40 px-4 text-sm font-semibold hover:bg-surface-alt disabled:opacity-60">{pending ? "Resetting..." : "Reset password"}</button>
    </form>
  );
}

export function ToggleStaffButton({ profileId, field, label }: { profileId: number; field: "approved" | "active"; label: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(toggleStaffAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action}>
      <input type="hidden" name="profileId" value={profileId} />
      <input type="hidden" name="field" value={field} />
      <button disabled={pending} className="text-primary hover:underline text-xs disabled:opacity-60">{pending ? "..." : label}</button>
      {state.error && <span className="ml-2 text-xs text-danger">{state.error}</span>}
    </form>
  );
}

export function AddStaffInviteForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(addStaffInviteAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-5">
      <div className="sm:col-span-5 text-sm font-medium">Pre-provision staff (invite by email)</div>
      <div className="sm:col-span-5"><Msg state={state} /></div>
      <input name="firstName" placeholder="First name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
      <input name="lastName" placeholder="Last name" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
      <div><input name="email" type="email" placeholder="Email" required className="h-10 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{state.fieldErrors.email}</p>}</div>
      <select name="role" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="teacher">Teacher</option><option value="admin">Admin</option></select>
      <button disabled={pending} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Add invite"}</button>
      <p className="sm:col-span-5 text-xs text-muted">When this person signs in with this email (password or later Google), they’ll be linked to this school automatically.</p>
    </form>
  );
}
