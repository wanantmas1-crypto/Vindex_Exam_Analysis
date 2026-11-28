import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Add Learning Area" };

async function createArea(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const code = String(formData.get("code") || "").trim().toUpperCase();
  const name = String(formData.get("name") || "").trim();
  if (!code || !name) return;
  await db.learningArea.upsert({ where: { schoolId_code: { schoolId: session.schoolId, code } }, update: { name }, create: { schoolId: session.schoolId, code, name } });
  redirect("/areas");
}

export default function NewAreaPage() {
  return (
    <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Learning Areas</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Add learning area</h1>
      <form action={createArea} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">Code</label><input name="code" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" placeholder="e.g. MATH" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Name</label><input name="name" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" placeholder="e.g. Mathematics" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Save learning area</button>
      </form>
    </div>
  );
}
