import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "Comment Bank" };

async function addComment(formData: FormData) {
  "use server";
  const session = await getSession(); if (!session || session.role !== "admin") redirect("/login");
  const role = String(formData.get("role") || "teacher");
  const label = String(formData.get("label") || "").trim();
  const text = String(formData.get("text") || "").trim();
  if (!label || !text) return;
  await db.commentBank.create({ data: { schoolId: session.schoolId, role, label, text } });
  redirect("/setup/comments");
}

export default async function CommentBankPage() {
  const session = await getSession();
  let items: any[] = []; let error = "";
  try { if (session) items = await db.commentBank.findMany({ where: { schoolId: session.schoolId }, orderBy: [{ role: "asc" }, { sortOrder: "asc" }] }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Comment Bank</h1>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <form action={addComment} className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-4">
        <select name="role" className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="teacher">Teacher</option><option value="principal">Principal</option></select>
        <input name="label" placeholder="Label" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm" />
        <input name="text" placeholder="Comment text" required className="h-10 rounded-xl border border-border bg-bg/40 px-3 text-sm sm:col-span-2" />
        <button className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white sm:col-span-4">Add comment</button>
      </form>
      <div className="mt-6 rounded-2xl border border-border bg-surface shadow-sm overflow-hidden"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Role</th><th className="px-4 py-3">Label</th><th className="px-4 py-3">Text</th></tr></thead><tbody>{items.map(i=><tr key={i.id} className="border-t border-border"><td className="px-4 py-3 capitalize">{i.role}</td><td className="px-4 py-3">{i.label}</td><td className="px-4 py-3 text-muted">{i.text}</td></tr>)}{!items.length && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted">No comments yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
