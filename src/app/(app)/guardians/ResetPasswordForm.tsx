"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { resetGuardianPasswordAction, type ResetState } from "./actions";
const init: ResetState = { ok: false };
export function ResetGuardianPasswordForm({ guardianId }: { guardianId: number }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(resetGuardianPasswordAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return <form action={action} className="flex flex-col gap-1"><div className="flex gap-2"><input type="hidden" name="guardianId" value={guardianId} /><input name="password" type="password" placeholder="New password" minLength={8} required className="h-9 w-36 rounded-lg border border-border bg-bg/40 px-2 text-sm" /><button disabled={pending} className="text-primary hover:underline text-xs disabled:opacity-60">{pending?"...":"Reset"}</button></div>{state.guardianId===guardianId && state.error && <span className="text-xs text-danger">{state.error}</span>}{state.guardianId===guardianId && state.message && <span className="text-xs text-success">{state.message}</span>}</form>;
}
