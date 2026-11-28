import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "School Branding" };

async function saveBranding(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const motto = String(formData.get("motto") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const knecCode = String(formData.get("knecCode") || "").trim();
  const logoUrlInput = String(formData.get("logoUrl") || "").trim();
  const file = formData.get("logoFile") as File | null;
  let logoUrl = logoUrlInput;
  if (file && file.size > 0 && file.size < 1024 * 1024 * 2) {
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = file.type || "image/png";
    logoUrl = `data:${mime};base64,${buf.toString("base64")}`;
  }
  await db.school.update({ where: { id: session.schoolId }, data: { name, motto, address, knecCode, ...(logoUrl ? { logoUrl } : {}) } });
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
        {school?.logoUrl && <img src={school.logoUrl} alt="School logo" className="h-20 w-20 rounded-xl border border-border object-contain bg-white p-1" />}
        <div><label className="mb-1.5 block text-sm font-medium">School name</label><input name="name" defaultValue={school?.name || ""} required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Motto</label><input name="motto" defaultValue={school?.motto || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Address</label><input name="address" defaultValue={school?.address || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">KNEC Code</label><input name="knecCode" defaultValue={school?.knecCode || ""} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Logo URL</label><input name="logoUrl" defaultValue={school?.logoUrl?.startsWith("data:") ? "" : (school?.logoUrl || "")} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" placeholder="https://..." /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or upload logo (max 2MB)</label><input type="file" name="logoFile" accept="image/*" className="block w-full text-sm" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save branding</button>
      </form>
    </div>
  );
}
