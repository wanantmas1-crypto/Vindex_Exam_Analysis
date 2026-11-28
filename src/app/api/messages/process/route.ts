import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { processQueuedMessages } from "@/lib/messaging";

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await processQueuedMessages(100);
  return NextResponse.json(result);
}
