import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const secret = process.env.DELIVERY_WEBHOOK_SECRET;
  if (secret) {
    const header = req.headers.get("x-webhook-secret");
    if (header !== secret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  const status = String(body?.status || "").toLowerCase();
  if (!id || !["queued","sending","sent","failed"].includes(status)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  await db.outboundMessage.updateMany({ where: { id }, data: { status: status as any, error: String(body?.error || ""), sentAt: status === "sent" ? new Date() : undefined } });
  return NextResponse.json({ ok: true });
}
