import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { EditGuardianForm } from "./form";

export const metadata = { title: "Edit Guardian" };
export const instant = false;

export default async function EditGuardianPage({ params }: { params: Promise<{ guardianId: string }> }) {
  const { guardianId } = await params;
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/dashboard");
  const id = Number(guardianId);
  if (!Number.isFinite(id)) notFound();
  const guardian = await db.guardian.findFirst({ where: { id, schoolId: session.schoolId } });
  if (!guardian) notFound();
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Edit guardian</h1>
      <EditGuardianForm guardian={{ id: guardian.id, name: guardian.name, phone: guardian.phone, email: guardian.email || "", relationship: guardian.relationship || "" }} />
    </div>
  );
}
