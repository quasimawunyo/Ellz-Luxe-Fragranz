"use client";

import { useEffect } from "react";
import { useCartLive } from "@/components/cart/cart-live";
import type { ResolvedCart } from "@/lib/cart/types";

export function CartLoader() {
  const live = useCartLive();
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    fetch("/api/cart", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((cart: ResolvedCart | null) => {
        if (!cancelled && cart) live.seed(cart);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [live]);
  return null;
}
