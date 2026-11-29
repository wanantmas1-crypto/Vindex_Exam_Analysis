import { getSession } from "@/lib/auth";
import { CreateSchoolForm } from "./CreateSchoolForm";

export const metadata = { title: "Create School" };

export default async function NewSchoolPage() {
  const session = await getSession();
  if (!session?.isSuperuser) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold">Not allowed</h1>
        <p className="mt-2 text-muted">Only the global superadmin can access this area.</p>
      </div>
    );
  }
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Platform</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Create school</h1>
      <p className="mt-2 text-muted">Create a new school and optionally set its first admin account.</p>
      <CreateSchoolForm />
    </div>
  );
}