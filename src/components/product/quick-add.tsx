"use client";

import Link from "next/link";
import { useAddToCart } from "@/components/cart/use-add-to-cart";
import { AddToCartButton } from "@/components/product/add-to-cart-button";
import type { ResolvedCartLine } from "@/lib/cart/types";

export function QuickAdd({
  variantId,
  disabled,
  wide,
  label = "Add to cart",
  line,
}: {
  variantId: string;
  disabled?: boolean;
  wide?: boolean;
  label?: string;
  line?: ResolvedCartLine;
}) {
  const { state, action, added } = useAddToCart(line);

  return (
    <form action={action} className={wide ? "w-full" : undefined}>
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="quantity" value="1" />
      <AddToCartButton label={label} added={added} disabled={disabled} className={wide ? "w-full rounded-full" : undefined} />
      {state?.ok ? (
        <p role="status" className="mt-2 text-xs text-leaf">
          Added to cart. <Link href="/cart" className="underline">View cart</Link>
        </p>
      ) : null}
      {state?.error ? (
        <p role="alert" className="mt-2 text-xs text-red-800">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
