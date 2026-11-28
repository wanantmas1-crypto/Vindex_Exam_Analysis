import { db } from "./db";

export async function auditLog(input: { schoolId?: number | null; userId?: number | null; action: string; entity?: string; entityId?: string | number | null; detail?: string }) {
  try {
    await db.auditLog.create({
      data: {
        schoolId: input.schoolId ?? null,
        userId: input.userId ?? null,
        action: input.action,
        entity: input.entity ?? "",
        entityId: input.entityId == null ? "" : String(input.entityId),
        detail: input.detail ?? "",
      },
    });
  } catch {
    // Audit should not block primary flow if table is unavailable in some envs.
  }
}
