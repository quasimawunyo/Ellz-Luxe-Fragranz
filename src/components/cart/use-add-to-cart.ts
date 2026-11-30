"use client";

import { useEffect, useRef, useState } from "react";
import { addToCartAction, type CartFormState } from "@/app/actions/cart";
import { useCartLive } from "@/components/cart/cart-live";
import type { ResolvedCartLine } from "@/lib/cart/types";

export function useAddToCart(line: ResolvedCartLine | undefined) {
  const live = useCartLive();
  const lock = useRef(false);
  const timer = useRef<number | null>(null);
  const [state, setState] = useState<CartFormState | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    };
  }, []);

  async function action(formData: FormData) {
    if (lock.current) return;
    lock.current = true;
    setAdded(false);
    try {
      const variantId = String(formData.get("variantId") ?? "");
      const quantity = Number(formData.get("quantity") ?? "1");
      const preview = line;
      if (live && variantId && Number.isInteger(quantity) && quantity >= 1) {
        live.apply({
          type: "add",
          variantId,
          quantity,
          line: preview && preview.variantId === variantId ? preview : undefined,
        });
      }
      const result = await addToCartAction(null, formData);
      if (result.cart) live?.confirm(result.cart);
      setState(result);
      if (result.ok) {
        setAdded(true);
        if (timer.current != null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setAdded(false), 1200);
      }
    } finally {
      lock.current = false;
    }
  }

  return { state, action, added };
}
