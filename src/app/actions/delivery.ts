"use server";

import { getStoreSettings } from "@/lib/catalog/queries";
import { quoteDelivery, type DeliveryQuote } from "@/lib/delivery/fees";

export async function deliveryQuoteAction(input: {
  methodId: string;
  region: string;
  locality: string;
}): Promise<DeliveryQuote> {
  const settings = await getStoreSettings();
  return quoteDelivery({
    methodId: input.methodId,
    region: input.region,
    locality: input.locality,
    fees: settings.deliveryFees,
  });
}
