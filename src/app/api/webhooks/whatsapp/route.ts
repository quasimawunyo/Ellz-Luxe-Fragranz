import { NextResponse } from "next/server";
import { getFaqs, getPublishedProducts, getStoreSettings } from "@/lib/catalog/queries";
import { env } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/admin";
import { readInboundMessages, whatsappSignatureMatches } from "@/lib/whatsapp/cloud";
import { answerShopWhatsApp } from "@/lib/whatsapp/reply";
import { sendWhatsAppText, showWhatsAppTyping, whatsappRepliesConfigured } from "@/lib/whatsapp/send";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && env.whatsappVerifyToken && token === env.whatsappVerifyToken && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response("Forbidden", { status: 403 });
}

async function claim(messageId: string) {
  const admin = createServiceClient();
  if (!admin) return true;
  const { error } = await admin.from("whatsapp_inbound").insert({ message_id: messageId });
  if (!error) return true;
  return error.code !== "23505";
}

async function release(messageId: string) {
  const admin = createServiceClient();
  if (!admin) return;
  await admin.from("whatsapp_inbound").delete().eq("message_id", messageId);
}

export async function POST(request: Request) {
  if (!whatsappRepliesConfigured() || !env.whatsappAppSecret) {
    return NextResponse.json({ error: "WhatsApp replies are not connected" }, { status: 503 });
  }
  const raw = await request.text();
  if (!whatsappSignatureMatches(raw, request.headers.get("x-hub-signature-256"), env.whatsappAppSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const incoming = readInboundMessages(payload);
  if (!incoming.length) return NextResponse.json({ ok: true });

  const [settings, products, faqs] = await Promise.all([getStoreSettings(), getPublishedProducts(), getFaqs()]);
  const shop = { siteUrl: env.siteUrl, settings, products, faqs };

  for (const message of incoming) {
    if (!(await claim(message.messageId))) continue;
    const answer = message.text
      ? answerShopWhatsApp(message.text, shop)
      : "Send your question as a text message and I will answer from the EllzLuxe shop.";
    try {
      try {
        await showWhatsAppTyping(message.messageId);
      } catch {
        /* A missed typing mark should not stop the answer. */
      }
      await sendWhatsAppText(message.from, answer);
    } catch (error) {
      await release(message.messageId);
      throw error;
    }
  }

  return NextResponse.json({ ok: true });
}
