import { NextResponse } from "next/server";
import { getSession, type SessionUser } from "./auth";

export type ApiError = { error: string; code?: string; issues?: unknown };

export function apiError(status: number, error: string, code?: string, issues?: unknown) {
  const body: ApiError = { error, ...(code ? { code } : {}), ...(issues ? { issues } : {}) };
  return NextResponse.json(body, { status });
}

export async function requireApiSession(): Promise<SessionUser | NextResponse> {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  return session;
}

export async function requireApiAdmin(): Promise<SessionUser | NextResponse> {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;
  if (session.role !== "admin") return apiError(403, "Forbidden", "FORBIDDEN");
  return session;
}
