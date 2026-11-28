import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "School Branding" };

async function saveBranding(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const motto = String(formData.get("motto") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const knecCode = String(formData.get("knecCode") || "").trim();
  await db.school.update({ where: { id: session.schoolId }, data: { name, motto, address, knecCode } });
  redirect("/setup/branding?saved=1");
}

export default async function BrandingPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const session = await getSession();
  const { saved } = await searchParams;
  let school: any = null; let error = "";
  try { if (session) school = await db.school.findUnique({ where: { id: session.schoolId } }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">School Branding</h1>
      {saved && <div className="mt-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">Saved.</div>}
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={saveBranding} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">School name</label><input name="name" defaultValue={school?.name || ""} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Motto</label><input name="motto" defaultValue={school?.motto || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Address</label><input name="address" defaultValue={school?.address || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">KNEC Code</label><input name="knecCode" defaultValue={school?.knecCode || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save branding</button>
      </form>
    </div>
  );
}
