import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Import Guardians" };

function parseCSV(text: string) {
  const lines = text.replace(/\r\n/g, "\n").split("\n").map(l=>l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(",").map(h=>h.trim().toLowerCase());
  const start = header.includes("phone") ? 1 : 0;
  const rows: any[] = [];
  for (let i=start;i<lines.length;i++){ const cols=lines[i].split(",").map(c=>c.trim()); if(start===1){ const obj:any={}; header.forEach((h,idx)=>obj[h]=cols[idx]||""); rows.push(obj);} else rows.push({name:cols[0]||"",phone:cols[1]||"",email:cols[2]||""}); }
  return rows;
}

async function importGuardians(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session) redirect("/login");
  const file = formData.get("file") as File | null;
  const text = file && file.size ? await file.text() : String(formData.get("csv")||"");
  const rows = parseCSV(text);
  let count = 0;
  for (const r of rows) {
    const name = String(r.name||"").trim(); const phone = String(r.phone||"").trim(); const email = String(r.email||"").trim();
    if (!name || !phone) continue;
    await db.guardian.upsert({ where: { schoolId_phone: { schoolId: session.schoolId, phone } }, update: { name, email }, create: { schoolId: session.schoolId, name, phone, email } });
    count++;
  }
  redirect(`/guardians?imported=${count}`);
}

export default function ImportGuardiansPage() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Import guardians (CSV)</h1>
      <p className="mt-2 text-muted">CSV columns: name,phone,email</p>
      <form action={importGuardians} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div><label className="mb-1.5 block text-sm font-medium">CSV file</label><input type="file" name="file" accept=".csv,text/csv" className="block w-full text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Or paste CSV</label><textarea name="csv" rows={8} className="w-full rounded-xl border border-border bg-bg/40 p-3 text-sm font-mono" placeholder="name,phone,email&#10;Jane Doe,0712345678,jane@example.com" /></div>
        <button className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white">Import</button>
      </form>
    </div>
  );
}
