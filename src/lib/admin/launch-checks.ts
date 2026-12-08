import "server-only";

import { launchAttention, lowStockSizes } from "@/lib/admin/launch-checks-format";
import { listContactMessages } from "@/lib/admin/inbox";
import { getAllProductsForAdmin, getStoreSettings } from "@/lib/catalog/queries";
import { looksLikeTest } from "@/lib/orders/desk";
import { listOrders } from "@/lib/orders/store";
import { createServiceClient } from "@/lib/supabase/admin";

const PRIVATE_SETTING_KEYS = ["momo_merchant_id", "bank_name", "bank_account"] as const;

function errorCode(error: { code?: string } | null) {
  return error?.code ?? "";
}

async function privateSettingsReady(): Promise<boolean | null> {
  try {
    const admin = createServiceClient();
    if (!admin) return null;
    const probe = await admin.from("store_private_settings").select("key").limit(1);
    if (probe.error) return errorCode(probe.error) === "42P01" || errorCode(probe.error) === "PGRST205" ? false : null;
    const leftovers = await admin.from("store_settings").select("key").in("key", [...PRIVATE_SETTING_KEYS]);
    if (leftovers.error) return null;
    return (leftovers.data ?? []).length === 0;
  } catch {
    return null;
  }
}

async function rateLimitReady(): Promise<boolean | null> {
  try {
    const admin = createServiceClient();
    if (!admin) return null;
    const { error } = await admin.rpc("rate_limit_hit", {
      p_key: "admin-launch-check",
      p_limit: 1000000,
      p_window_seconds: 60,
    });
    if (!error) return true;
    return errorCode(error) === "42883" || errorCode(error) === "PGRST202" ? false : null;
  } catch {
    return null;
  }
}

function paidOrderCount(orders: { paymentStatus: string }[]): number | null {
  try {
    return orders.filter((order) => order.paymentStatus === "paid").length;
  } catch {
    return null;
  }
}

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

export async function loadLaunchAttention(now = new Date()) {
  const [products, orders, settings, messages, privateReady, rateReady] = await Promise.all([
    getAllProductsForAdmin(),
    listOrders(),
    getStoreSettings(),
    listContactMessages(false, 200),
    privateSettingsReady(),
    rateLimitReady(),
  ]);
  const shop = { email: settings.contactEmail, phone: settings.contactPhone };
  const cutoff = now.getTime() - TWO_DAYS_MS;
  const lines = launchAttention({
    privateSettingsReady: privateReady,
    rateLimitReady: rateReady,
    paidOrders: paidOrderCount(orders),
    underpriced: products.flatMap((product) =>
      product.variants
        .filter((variant) => variant.priceMinor < 5000)
        .map((variant) => ({ productName: product.name, label: variant.label })),
    ),
    untracked: products.reduce((count, product) => count + product.variants.filter((variant) => !variant.trackStock).length, 0),
    testLike: orders.filter((order) => looksLikeTest(order, shop)).length,
    unanswered: messages.filter((message) => !message.isSpam && !message.answeredAt && new Date(message.createdAt).getTime() < cutoff).length,
    oversold: orders.filter(
      (order) => order.paymentStatus === "paid" && !order.isTest && order.needsAttention && /not enough stock|oversold/i.test(order.attentionNote ?? ""),
    ).length,
  });
  return { lines, lowStock: lowStockSizes(products) };
}
