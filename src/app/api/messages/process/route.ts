import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import { requireApiAdmin } from "@/lib/api-auth";
import { processQueuedMessages } from "@/lib/messaging";

export async function POST() {
  const session = await requireApiAdmin();
  if (session instanceof NextResponse) return session;
  const result = await processQueuedMessages(100);
  return NextResponse.json({ ok: true, ...result });
}
