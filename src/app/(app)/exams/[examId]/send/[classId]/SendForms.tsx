"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { queueMessagesAction, processMessagesAction, type SendState } from "./actions";
const init: SendState = { ok: false };
export function QueueForm({ examId, classId }: { examId: number; classId: number }) {
  const router = useRouter(); const [state, action, pending] = useActionState(queueMessagesAction, init);
  useEffect(()=>{ if(state.ok) router.refresh(); },[state.ok,router]);
  return <form action={action}><input type="hidden" name="examId" value={examId} /><input type="hidden" name="classId" value={classId} /><button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending?"Queuing...":"Queue parent notifications"}</button>{state.error && <p className="mt-2 text-xs text-danger">{state.error}</p>}{state.message && <p className="mt-2 text-xs text-success">{state.message}</p>}</form>;
}
export function ProcessForm({ examId, classId }: { examId: number; classId: number }) {
  const router = useRouter(); const [state, action, pending] = useActionState(processMessagesAction, init);
  useEffect(()=>{ if(state.ok) router.refresh(); },[state.ok,router]);
  return <form action={action}><input type="hidden" name="examId" value={examId} /><input type="hidden" name="classId" value={classId} /><button disabled={pending} className="h-11 rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-alt disabled:opacity-60">{pending?"Processing...":"Process queue"}</button>{state.error && <p className="mt-2 text-xs text-danger">{state.error}</p>}{state.message && <p className="mt-2 text-xs text-success">{state.message}</p>}</form>;
}
