"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { customerCheckoutError, validationState } from "@/lib/forms/errors";
import { checkoutSchema } from "@/lib/validations";
import { createPendingOrder } from "@/lib/orders/store";
import { getAuthContext } from "@/lib/auth/session";
import { notifyAnnexOfOrder } from "@/lib/notify/order";
import { redirectToHostedPayment } from "@/lib/payments/hosted";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { guardForm } from "@/lib/spam";

const QUIET_CHECKOUT_ERROR = "We could not place the order. Please try again.";

async function hourlyLimit(ip: string, email: string) {
  const address = email.trim().toLowerCase();
  const windowMs = 60 * 60 * 1000;
  if (!(await rateLimit(`checkout:ip:${ip}`, 3, windowMs)).ok) return false;
  if (!(await rateLimit(`checkout:email:${address}`, 3, windowMs)).ok) return false;
  return true;
}

export async function placeOrderAction(_prev: { error?: string } | null, formData: FormData) {
  const notes = String(formData.get("notes") ?? "");
  const guard = guardForm(formData, notes);
  if ("drop" in guard || "error" in guard) return { error: QUIET_CHECKOUT_ERROR };

  const parsed = checkoutSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    region: formData.get("region"),
    locality: formData.get("locality"),
    addressLine: formData.get("addressLine"),
    deliveryMethodId: formData.get("deliveryMethodId"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return validationState(parsed.error);

  const hdrs = await headers();
  const ip = clientIp(hdrs.get("x-forwarded-for"));
  if (!(await hourlyLimit(ip, parsed.data.email))) {
    return { error: "Please wait before sending another message." };
  }

  try {
    const auth = await getAuthContext();
    const order = await createPendingOrder(parsed.data, auth.user?.id ?? null);
    updateTag("storefront");
    try {
      await notifyAnnexOfOrder(order);
    } catch {
      /* Annex ping must not block checkout. */
    }
    await redirectToHostedPayment(order);
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) {
      throw error;
    }
    return { error: error instanceof Error ? customerCheckoutError(error.message) : "We could not place the order. Please try again." };
  }
  return { error: "Checkout failed." };
}
