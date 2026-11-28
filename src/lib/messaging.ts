import { db } from "./db";

export type DeliveryResult = { ok: boolean; providerId?: string; error?: string };

export interface MessagingProvider {
  send(input: { to: string; body: string; channel: "sms" | "whatsapp" }): Promise<DeliveryResult>;
}

class ConsoleProvider implements MessagingProvider {
  async send(input: { to: string; body: string; channel: "sms" | "whatsapp" }) {
    console.log(`[messaging:${input.channel}] to=${input.to} body=${input.body}`);
    return { ok: true, providerId: `console-${Date.now()}` };
  }
}

export function getMessagingProvider(): MessagingProvider {
  // Plug real providers here (Twilio, WhatsApp Cloud, etc.) based on env.
  return new ConsoleProvider();
}

export async function processQueuedMessages(limit = 50) {
  const provider = getMessagingProvider();
  const messages = await db.outboundMessage.findMany({ where: { status: "queued" }, orderBy: { createdAt: "asc" }, take: limit });
  let sent = 0; let failed = 0;
  for (const m of messages) {
    await db.outboundMessage.update({ where: { id: m.id }, data: { status: "sending", attempts: { increment: 1 } } });
    try {
      const res = await provider.send({ to: m.toNumber, body: m.body, channel: m.channel as any });
      if (res.ok) {
        await db.outboundMessage.update({ where: { id: m.id }, data: { status: "sent", sentAt: new Date(), error: "" } });
        sent++;
      } else {
        await db.outboundMessage.update({ where: { id: m.id }, data: { status: "failed", error: res.error || "Failed" } });
        failed++;
      }
    } catch (e: any) {
      await db.outboundMessage.update({ where: { id: m.id }, data: { status: "failed", error: e.message || "Failed" } });
      failed++;
    }
  }
  return { processed: messages.length, sent, failed };
}
