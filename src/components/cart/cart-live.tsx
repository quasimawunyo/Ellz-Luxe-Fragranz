"use client";

import { createContext, useContext, useEffect, useMemo, useOptimistic, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ResolvedCart, ResolvedCartLine } from "@/lib/cart/types";
import { lineTotalMinor } from "@/lib/money";

export type CartPatch =
  | { type: "add"; variantId: string; quantity: number; line?: ResolvedCartLine }
  | { type: "set"; variantId: string; quantity: number };

type CartLiveValue = {
  cart: ResolvedCart;
  apply: (patch: CartPatch) => void;
  confirm: (cart: ResolvedCart) => void;
  seed: (cart: ResolvedCart) => void;
};

export const EMPTY_CART: ResolvedCart = {
  lines: [],
  subtotalMinor: 0,
  currencyCode: "GHS",
  itemCount: 0,
};

const CartContext = createContext<CartLiveValue | null>(null);

function totals(lines: ResolvedCartLine[], currencyCode: string): ResolvedCart {
  return {
    lines,
    currencyCode,
    subtotalMinor: lines.reduce((sum, line) => sum + line.lineMinor, 0),
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
  };
}

export function applyCartPatch(cart: ResolvedCart, patch: CartPatch): ResolvedCart {
  let lines = cart.lines.map((line) => ({ ...line }));
  if (patch.type === "add") {
    const found = lines.find((line) => line.variantId === patch.variantId);
    if (found) {
      found.quantity += patch.quantity;
      found.lineMinor = lineTotalMinor(found.unitMinor, found.quantity);
    } else if (patch.line) {
      lines.push({
        ...patch.line,
        variantId: patch.variantId,
        quantity: patch.quantity,
        lineMinor: lineTotalMinor(patch.line.unitMinor, patch.quantity),
      });
    }
  } else if (patch.quantity <= 0) {
    lines = lines.filter((line) => line.variantId !== patch.variantId);
  } else {
    const found = lines.find((line) => line.variantId === patch.variantId);
    if (found) {
      found.quantity = patch.quantity;
      found.lineMinor = lineTotalMinor(found.unitMinor, found.quantity);
    }
  }
  return totals(lines, cart.currencyCode);
}

function cartKey(cart: ResolvedCart) {
  return `${cart.currencyCode}|${cart.lines.map((line) => `${line.variantId}:${line.quantity}:${line.lineMinor}`).join(",")}`;
}

export function CartLive({ initial, children }: { initial: ResolvedCart; children: React.ReactNode }) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(initial);
  const write = useRef<{ key: string; at: number } | null>(null);
  const [optimistic, apply] = useOptimistic(confirmed, applyCartPatch);
  const serverKey = cartKey(initial);
  const seeded = useRef(false);

  useEffect(() => {
    const recent = write.current != null && Date.now() - write.current.at < 8000;
    if (recent && write.current?.key !== serverKey) return;
    if (seeded.current && serverKey === cartKey(EMPTY_CART)) return;
    setConfirmed(initial);
  }, [initial, serverKey]);

  const value = useMemo<CartLiveValue>(
    () => ({
      cart: optimistic,
      apply,
      confirm(cart) {
        write.current = { key: cartKey(cart), at: Date.now() };
        setConfirmed(cart);
        setTimeout(() => router.refresh(), 0);
      },
      seed(cart) {
        const recent = write.current != null && Date.now() - write.current.at < 8000;
        if (recent) return;
        seeded.current = true;
        setConfirmed(cart);
      },
    }),
    [apply, optimistic, router],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCartLive() {
  return useContext(CartContext);
}

export function CartHydrate({ cart }: { cart: ResolvedCart }) {
  const live = useCartLive();
  const key = cartKey(cart);
  const applied = useRef("");
  useEffect(() => {
    if (!live || applied.current === key) return;
    applied.current = key;
    live.seed(cart);
  }, [cart, key, live]);
  return null;
}
