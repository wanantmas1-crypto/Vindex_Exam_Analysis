import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Import Learners" };

function parseCSV(text: string) {
  const lines = text.replace(/\r\n/g, "\n").split("\n").map(l => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(",").map(h => h.trim().toLowerCase());
  const start = header.includes("admissionno") || header.includes("admission_no") ? 1 : 0;
  const rows = [];
  for (let i = start; i < lines.length; i++) {
    const cols = lines[i].split(",").map(c => c.trim());
    if (start === 1) {
      const obj: any = {};
      header.forEach((h, idx) => obj[h] = cols[idx] || "");
      rows.push(obj);
    } else {
      rows.push({ admissionno: cols[0]||"", surname: cols[1]||"", firstname: cols[2]||"", lastname: cols[3]||"", gender: cols[4]||"" });
    }
  }
  return rows;
}

async function importLearners(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const file = formData.get("file") as File | null;
  const text = file && file.size ? await file.text() : String(formData.get("csv") || "");
  const rows = parseCSV(text);
  let count = 0;
  for (const r of rows) {
    const admissionNo = String(r.admissionno || r.admission_no || r.admission || "").trim();
    const firstName = String(r.firstname || r.first_name || "").trim();
    if (!admissionNo || !firstName) continue;
    const surname = String(r.surname || "").trim();
    const lastName = String(r.lastname || r.last_name || "").trim();
    const genderRaw = String(r.gender || "").trim().toUpperCase();
    const gender = genderRaw === "M" || genderRaw === "F" ? genderRaw : null;
    await db.learner.upsert({
      where: { schoolId_admissionNo: { schoolId: session.schoolId, admissionNo } },
      update: { firstName, surname, lastName, gender: gender as any },
      create: { schoolId: session.schoolId, admissionNo, firstName, surname, lastName, gender: gender as any },
    });
    count++;
  }
  redirect(`/learners?imported=${count}`);
}

export default function ImportLearnersPage() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Import learners (CSV)</h1>
      <p className="mt-2 text-muted">CSV columns: admissionNo,surname,firstName,lastName,gender</p>
      <form action={importLearners} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">CSV file</label><input type="file" name="file" accept=".csv,text/csv" className="block w-full text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or paste CSV</label><textarea name="csv" rows={8} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm font-mono" placeholder="admissionNo,surname,firstName,lastName,gender&#10;A001,Doe,Jane,,F" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Import</button>
      </form>
    </div>
  );
}
