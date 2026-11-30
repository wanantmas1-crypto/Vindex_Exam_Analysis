"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { saveBrandingAction, type SimpleState } from "./actions";
const init: SimpleState = { ok: false };
export function BrandingForm({ school }: { school: any }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveBrandingAction, init);
  useEffect(() => { if (state.ok) router.refresh(); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      {state.message && <div className="rounded-xl border border-success/20 bg-success/10 p-3 text-sm text-success">{state.message}</div>}
      <div><label className="mb-1.5 block text-sm font-medium">School name</label><input name="name" defaultValue={school?.name || ""} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="text-xs text-danger mt-1">{state.fieldErrors.name}</p>}</div>
      <div><label className="mb-1.5 block text-sm font-medium">Motto</label><input name="motto" defaultValue={school?.motto || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Address</label><input name="address" defaultValue={school?.address || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1.5 block text-sm font-medium">KNEC / school code</label><input name="knecCode" defaultValue={school?.knecCode || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Logo URL</label><input name="logoUrl" defaultValue={school?.logoUrl?.startsWith("data:") ? "" : school?.logoUrl || ""} placeholder="https://..." className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Or upload logo</label><input name="logoFile" type="file" accept="image/*" className="block w-full text-sm" />{state.fieldErrors?.logoFile && <p className="text-xs text-danger mt-1">{state.fieldErrors.logoFile}</p>}</div>
      {school?.logoUrl && <div className="rounded-xl border border-border bg-bg/40 p-3"><p className="text-xs text-muted mb-2">Current logo</p><img src={school.logoUrl} alt="Logo" className="h-16 w-16 object-contain" /></div>}
      <div className="flex items-center gap-2">
        <input id="allowAreaHeadsToEnterMarks" name="allowAreaHeadsToEnterMarks" type="checkbox" defaultChecked={!!school?.allowAreaHeadsToEnterMarks} className="h-4 w-4" />
        <label htmlFor="allowAreaHeadsToEnterMarks" className="text-sm font-medium">Allow learning area heads to enter marks in their area</label>
      </div>
      <div className="border-t border-border pt-4 mt-4">
        <p className="text-sm font-semibold mb-2">Teacher submission messages (shown on teacher dashboard)</p>
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Message when teachers submit early (congratulations)</label>
            <textarea name="teacherCongratsMessage" defaultValue={school?.teacherCongratsMessage || ""} rows={2} className="w-full rounded-xl border border-border bg-bg/40 px-3 py-2 text-sm" placeholder="Great work! You submitted marks early." />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Message when teachers are late/delayed (improvement reminder)</label>
            <textarea name="teacherImproveMessage" defaultValue={school?.teacherImproveMessage || ""} rows={2} className="w-full rounded-xl border border-border bg-bg/40 px-3 py-2 text-sm" placeholder="Please submit pending marks to meet deadlines." />
          </div>
        </div>
      </div>
      <button disabled={pending} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Saving..." : "Save branding"}</button>
    </form>
  );
}
