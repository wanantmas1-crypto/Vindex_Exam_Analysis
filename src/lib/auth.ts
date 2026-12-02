import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./db";

const COOKIE = "vx_session";
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  title?: string;
  role: "admin" | "teacher";
  schoolId: number;
  isSuperuser: boolean;
  lastActiveAt?: number;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser) {
  const payload = { ...user, lastActiveAt: Date.now() };
  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}

export async function authenticate(identifier: string, password: string) {
  const id = identifier.trim().toLowerCase();
  const user = await db.user.findFirst({
    where: {
      isActive: true,
      OR: [{ email: id }, { username: id }],
    },
    include: { profile: true },
  });
  if (!user) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;
  if (user.isSuperuser) {
    const schoolId = user.profile?.schoolId ?? 0;
    return {
      id: user.id,
      email: user.email,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      title: user.title || "",
      role: (user.profile?.role as "admin" | "teacher") ?? "admin",
      schoolId,
      isSuperuser: true,
    } satisfies SessionUser;
  }
  // If user has approved profile, allow (but check if school is frozen)
  if (user.profile && user.profile.isApproved) {
    const school = await db.school.findUnique({ where: { id: user.profile.schoolId }, select: { isFrozen: true } });
    if (school?.isFrozen) return null; // school frozen, deny login
    return {
      id: user.id,
      email: user.email,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      title: user.title || "",
      role: user.profile.role as "admin" | "teacher",
      schoolId: user.profile.schoolId,
      isSuperuser: false,
    } satisfies SessionUser;
  }
  // Try to match a pending staff invite by email
  const invite = await db.staffInvite.findFirst({
    where: { email: user.email.toLowerCase(), acceptedAt: null },
    orderBy: { createdAt: "asc" },
  });
  if (invite) {
    const school = await db.school.findUnique({ where: { id: invite.schoolId }, select: { isFrozen: true } });
    if (school?.isFrozen) return null;
    await db.staffProfile.create({
      data: {
        userId: user.id,
        schoolId: invite.schoolId,
        role: invite.role,
        isApproved: true,
      },
    });
    await db.staffInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date(), userId: user.id } });
    const profile = await db.staffProfile.findUnique({ where: { userId: user.id } });
    if (profile && profile.isApproved) {
      return {
        id: user.id,
        email: user.email,
        name: [user.firstName || invite.firstName, user.lastName || invite.lastName].filter(Boolean).join(" ") || user.email,
        title: user.title || "",
        role: profile.role as "admin" | "teacher",
        schoolId: profile.schoolId,
        isSuperuser: false,
      } satisfies SessionUser;
    }
  }
  return null;
}
