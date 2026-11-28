import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewGuardianForm } from "./form";

export const metadata = { title: "Add Guardian" };

export default async function NewGuardianPage() {
  const session = await getSession();
  if (session && session.role !== "admin") redirect("/dashboard");
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Add guardian</h1>
      <p className="mt-2 text-sm text-muted">Adding many guardians? <a href="/guardians/import" className="text-primary hover:underline">Use Excel/CSV import</a> or <a href="/api/import/templates/guardians?format=xlsx" className="text-primary hover:underline">download the template</a>.</p>
      <NewGuardianForm />
    </div>
  );
}
