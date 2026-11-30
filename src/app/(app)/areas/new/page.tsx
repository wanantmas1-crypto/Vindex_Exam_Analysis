import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewAreaForm } from "./form";

export const metadata = { title: "Add Learning Area" };
export const instant = false;

export default async function NewAreaPage() {
  const session = await getSession();
  if (session && session.role !== "admin") redirect("/dashboard");
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learning Areas</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Add learning area</h1>
      <p className="mt-2 text-sm text-muted">Need a template? <a href="/api/import/templates/areas?format=xlsx" className="text-primary hover:underline">Download XLSX template</a>.</p>
      <NewAreaForm />
    </div>
  );
}
