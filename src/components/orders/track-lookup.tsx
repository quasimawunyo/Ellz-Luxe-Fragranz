"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { trackOrderAction, type TrackLookupState } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function TrackLookup() {
  const [state, action, pending] = useActionState(trackOrderAction, null as TrackLookupState);
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const orderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.error) orderRef.current?.focus();
  }, [state]);

  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <Label htmlFor="orderNumber">Order number</Label>
        <Input
          ref={orderRef}
          id="orderNumber"
          name="orderNumber"
          value={orderNumber}
          onChange={(event) => setOrderNumber(event.target.value)}
          placeholder="ELF-…"
          required
          autoComplete="off"
          aria-invalid={state?.error ? true : undefined}
          aria-describedby={state?.error ? "track-error" : undefined}
        />
      </div>
      <div>
        <Label htmlFor="phone">Phone number used at checkout</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="024 000 0000"
          required
          autoComplete="tel"
          aria-invalid={state?.error ? true : undefined}
          aria-describedby={state?.error ? "track-error" : undefined}
        />
        {state?.error ? (
          <p id="track-error" role="alert" className="mt-2 text-sm text-red-800">
            {state.error}
          </p>
        ) : null}
      </div>
      <Button type="submit" variant="shop" disabled={pending} className="rounded-xl px-5">
        {pending ? "Looking…" : "See my order"}
      </Button>
      {state?.orders?.length ? (
        <ul className="space-y-4 pt-2">
          {state.orders.map((order) => (
            <li key={order.orderNumber} className="rounded-[1.25rem] border border-espresso/10 bg-white p-5">
              <p className="font-medium">{order.orderNumber}</p>
              <p className="mt-1 text-sm text-taupe">{order.placed}</p>
              <p className="mt-4 text-lg font-medium">{order.fulfilment}</p>
              <p className="mt-1 text-sm text-taupe">{order.payment}</p>
              <p className="mt-1 text-sm">{order.deliveryMethod}</p>
              <ul className="mt-4 space-y-1 text-sm">
                {order.items.map((item) => (
                  <li key={`${item.name}-${item.size}`}>
                    {item.name} · {item.size} × {item.quantity}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
