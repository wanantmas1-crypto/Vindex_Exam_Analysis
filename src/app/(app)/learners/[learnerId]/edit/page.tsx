import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { EditLearnerForm } from "./form";

export const metadata = { title: "Edit Learner" };
export const instant = false;

export default async function EditLearnerPage({ params }: { params: Promise<{ learnerId: string }> }) {
  const { learnerId } = await params;
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/dashboard");
  const id = Number(learnerId);
  if (!Number.isFinite(id)) notFound();
  const learner = await db.learner.findFirst({ where: { id, schoolId: session.schoolId }, include: { primaryGuardian: true } });
  if (!learner) notFound();
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Edit learner</h1>
      <EditLearnerForm learner={{
        id: learner.id,
        admissionNo: learner.admissionNo,
        firstName: learner.firstName,
        surname: learner.surname || "",
        lastName: learner.lastName || "",
        gender: learner.gender || "",
        status: learner.status || "active",
        guardianName: learner.primaryGuardian?.name || "",
        guardianPhone: learner.primaryGuardian?.phone || "",
        guardianEmail: learner.primaryGuardian?.email || "",
        guardianRelationship: learner.primaryGuardian?.relationship || "",
      }} />
    </div>
  );
}
