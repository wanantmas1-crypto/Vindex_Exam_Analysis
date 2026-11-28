import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { AddCommentForm } from "./CommentsForm";

export const metadata = { title: "Comment Bank" };

export default async function CommentBankPage() {
  const session = await getSession();
  let items: any[] = []; let error = "";
  try { if (session) items = await db.commentBank.findMany({ where: { schoolId: session.schoolId }, orderBy: [{ role: "asc" }, { sortOrder: "asc" }] }); } catch (e: any) { error = e.message; }
  return (
    <div className="max-w-4xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Setup</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Comment bank</h1>
      <p className="mt-2 text-muted">Reusable teacher/principal comment snippets for report cards.</p>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm">{error}</div>}
      <AddCommentForm />
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"><table className="w-full text-sm"><thead className="bg-bg/60 text-left text-muted"><tr><th className="px-4 py-3">Role</th><th className="px-4 py-3">Label</th><th className="px-4 py-3">Text</th></tr></thead><tbody>{items.map(i=><tr key={i.id} className="border-t border-border"><td className="px-4 py-3 text-muted capitalize">{i.role}</td><td className="px-4 py-3 font-medium">{i.label}</td><td className="px-4 py-3 text-muted">{i.text}</td></tr>)}{!items.length && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted">No comments yet.</td></tr>}</tbody></table></div>
    </div>
  );
}
