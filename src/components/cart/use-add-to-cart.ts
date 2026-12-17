"use client";

import { useEffect, useRef, useState } from "react";
import { addToCartAction, type CartFormState } from "@/app/actions/cart";
import { useCartLive } from "@/components/cart/cart-live";

export function useAddToCart() {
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
