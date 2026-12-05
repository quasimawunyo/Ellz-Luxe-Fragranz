import "server-only";

import { env, isSupabaseAdminConfigured } from "@/lib/env";
import { configuredSender } from "@/lib/notify/resend";
import { isMoolreConfigured } from "@/lib/payments/moolre";

export function getLaunchStatus() {
  const siteUrl = env.siteUrl.replace(/\/$/, "");
  return {
    siteUrl,
    moolreWebhook: `${siteUrl}/api/webhooks/moolre`,
    canSaveCatalog: isSupabaseAdminConfigured(),
    moolre: isMoolreConfigured(),
    checkout: isMoolreConfigured() ? "Moolre" : "WhatsApp",
    orderEmail: Boolean(env.resendApiKey && configuredSender(env.orderNotifyFrom)),
    orderWhatsAppApi: Boolean(env.callMeBotApiKey),
    whatsappReplies: Boolean(env.whatsappToken && env.whatsappPhoneNumberId && env.whatsappVerifyToken && env.whatsappAppSecret),
    whatsappWebhook: `${siteUrl}/api/webhooks/whatsapp`,
    orderPush: Boolean(env.orderNtfyTopic),
    orderPushUrl: env.orderNtfyTopic ? `https://ntfy.sh/${env.orderNtfyTopic}` : null,
  };
}
