import { cookies } from "next/headers";
import type { SessionUser } from "./auth";

const COOKIE = "vx_admin_school";

export async function getSelectedSchoolIdForSuperadmin(): Promise<number | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function setSelectedSchoolIdForSuperadmin(schoolId: number) {
  const jar = await cookies();
  jar.set(COOKIE, String(schoolId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSelectedSchoolIdForSuperadmin() {
  const jar = await cookies();
  jar.set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function getEffectiveSchoolId(session: SessionUser): Promise<number | null> {
  if (!session.isSuperuser) return session.schoolId;
  const picked = await getSelectedSchoolIdForSuperadmin();
  return picked ?? (session.schoolId > 0 ? session.schoolId : null);
}