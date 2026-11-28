import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewLearnerForm } from "./form";

export const metadata = { title: "Add Learner" };

export default async function NewLearnerPage() {
  const session = await getSession();
  if (session && session.role !== "admin") redirect("/dashboard");
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Add learner</h1>
      <p className="mt-2 text-sm text-muted">Adding many learners? <a href="/learners/import" className="text-primary hover:underline">Use Excel/CSV import</a> or <a href="/api/import/templates/learners?format=xlsx" className="text-primary hover:underline">download the template</a>.</p>
      <NewLearnerForm />
    </div>
  );
}
