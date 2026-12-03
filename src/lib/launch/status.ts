import "server-only";

import { env, isSupabaseAdminConfigured } from "@/lib/env";
import { configuredSender } from "@/lib/notify/resend";
import { isMoolreConfigured } from "@/lib/payments/moolre";
import { isPaystackConfigured } from "@/lib/payments/paystack";

export function getLaunchStatus() {
  const siteUrl = env.siteUrl.replace(/\/$/, "");
  return {
    siteUrl,
    moolreWebhook: `${siteUrl}/api/webhooks/moolre`,
    paystackWebhook: `${siteUrl}/api/webhooks/paystack`,
    canSaveCatalog: isSupabaseAdminConfigured(),
    moolre: isMoolreConfigured(),
    paystack: isPaystackConfigured(),
    checkout: isMoolreConfigured() ? "Moolre" : isPaystackConfigured() ? "Paystack" : "WhatsApp",
    orderEmail: Boolean(env.resendApiKey && configuredSender(env.orderNotifyFrom)),
    orderWhatsAppApi: Boolean(env.callMeBotApiKey),
    whatsappReplies: Boolean(env.whatsappToken && env.whatsappPhoneNumberId && env.whatsappVerifyToken && env.whatsappAppSecret),
    whatsappWebhook: `${siteUrl}/api/webhooks/whatsapp`,
    orderPush: Boolean(env.orderNtfyTopic),
    orderPushUrl: env.orderNtfyTopic ? `https://ntfy.sh/${env.orderNtfyTopic}` : null,
  };
}
