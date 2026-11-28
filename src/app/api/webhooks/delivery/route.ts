import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const secret = process.env.DELIVERY_WEBHOOK_SECRET;
  if (secret) {
    const header = req.headers.get("x-webhook-secret");
    if (header !== secret) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  }
  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  const status = String(body?.status || "").toLowerCase();
  if (!id || !["queued","sending","sent","failed"].includes(status)) {
    return apiError(400, "Invalid payload", "INVALID_PAYLOAD");
  }
  await db.outboundMessage.updateMany({ where: { id }, data: { status: status as any, error: String(body?.error || ""), sentAt: status === "sent" ? new Date() : undefined } });
  return NextResponse.json({ ok: true });
}
