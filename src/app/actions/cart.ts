"use server";

import { addItemToCart, updateCartQuantity } from "@/lib/cart/store";
import type { ResolvedCart } from "@/lib/cart/types";
import { validationState, type FormState } from "@/lib/forms/errors";
import { addToCartSchema, updateCartItemSchema } from "@/lib/validations";

export type CartFormState = FormState & { cart?: ResolvedCart };

export async function addToCartAction(_prev: CartFormState | null, formData: FormData): Promise<CartFormState> {
  const parsed = addToCartSchema.safeParse({
    variantId: formData.get("variantId"),
    quantity: formData.get("quantity"),
  });
  if (!parsed.success) return validationState(parsed.error);
  try {
    const cart = await addItemToCart(parsed.data.variantId, parsed.data.quantity);
    return { ok: true as const, cart };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add to cart." };
  }
}

export async function updateCartAction(_prev: CartFormState | null, formData: FormData): Promise<CartFormState> {
  const parsed = updateCartItemSchema.safeParse({
    variantId: formData.get("variantId"),
    quantity: formData.get("quantity"),
  });
  if (!parsed.success) return validationState(parsed.error);
  try {
    const cart = await updateCartQuantity(parsed.data.variantId, parsed.data.quantity);
    return { ok: true as const, cart };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update cart." };
  }
}
