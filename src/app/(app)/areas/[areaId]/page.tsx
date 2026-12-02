import { getSession } from "@/lib/auth";
import { getEffectiveSchoolId } from "@/lib/school-context";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { EditAreaForm } from "./form";

export const metadata = { title: "Edit Learning Area" };
export const instant = false;

export default async function EditAreaPage({ params }: { params: Promise<{ areaId: string }> }) {
  const { areaId } = await params;
  const session = await getSession();
  if (!session || (session.role !== "admin" && !session.isSuperuser)) redirect("/dashboard");
  const schoolId = session.isSuperuser ? await getEffectiveSchoolId(session) : session.schoolId;
  if (!schoolId) redirect("/superadmin");
  const id = Number(areaId);
  if (!Number.isFinite(id)) notFound();
  const area = await db.learningArea.findFirst({ where: { id, schoolId } });
  if (!area) notFound();
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learning Areas</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Edit learning area</h1>
      <EditAreaForm area={{ id: area.id, code: area.code, name: area.name }} />
    </div>
  );
}
