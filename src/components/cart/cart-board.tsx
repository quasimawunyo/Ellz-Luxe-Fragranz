"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { updateCartAction, type CartFormState } from "@/app/actions/cart";
import { useCartLive } from "@/components/cart/cart-live";
import { Button, buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/states";
import type { ResolvedCart } from "@/lib/cart/types";
import { DeliveryArea } from "@/components/checkout/delivery-area";
import { bottleSizeLabel } from "@/lib/catalog/helpers";
import type { DeliveryQuote } from "@/lib/delivery/fees";
import { DeliveryFeeTable } from "@/components/checkout/delivery-fee-table";
import { deliveryQuoteMessage } from "@/lib/shop-copy";
import { quantityTooHighMessage } from "@/lib/stock";
import { whatsappHref } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function CartBoard({
  initial,
  deliveryPromise,
  phone,
}: {
  initial: ResolvedCart;
  deliveryPromise: string;
  phone: string;
}) {
  const live = useCartLive();
  const cart = live?.cart ?? initial;
  const lock = useRef(false);
  const [problem, setProblem] = useState<{ variantId: string; source: "update" | "remove"; state: CartFormState } | null>(null);
  const [tooHigh, setTooHigh] = useState<{ variantId: string; message: string } | null>(null);
  const [areaQuote, setAreaQuote] = useState<DeliveryQuote | null>(null);
  const [place, setPlace] = useState({ region: "Greater Accra", area: "" });
  const quote = whatsappHref(
    phone,
    deliveryQuoteMessage(
      cart.lines.map((line) => ({ name: line.productName, sizeMl: sizeMlFromLabel(line.label) })),
      place,
    ),
  );

  async function change(formData: FormData) {
    if (lock.current) return;
    lock.current = true;
    const variantId = String(formData.get("variantId") ?? "");
    const quantity = Number(formData.get("quantity"));
    const line = cart.lines.find((item) => item.variantId === variantId);
    const tooHighMessage =
      line && quantity > 0
        ? quantityTooHighMessage(
            { trackStock: line.available != null, stockQuantity: line.available ?? 0, label: line.label },
            quantity,
            line.productName,
          )
        : null;
    if (tooHighMessage) {
      setTooHigh({ variantId, message: tooHighMessage });
      lock.current = false;
      return;
    }
    setTooHigh(null);
    try {
      if (live && variantId && Number.isInteger(quantity) && quantity >= 0 && quantity <= 6) {
        live.apply({ type: "set", variantId, quantity });
      }
      const result = await updateCartAction(null, formData);
      if (result.cart) live?.confirm(result.cart);
      const source = String(formData.get("quantity") ?? "") === "0" ? "remove" : "update";
      setProblem(result.error || result.fields ? { variantId, source, state: result } : null);
    } finally {
      lock.current = false;
    }
  }

  function noteQuantity(line: ResolvedCart["lines"][number], raw: string) {
    const next = Number.parseInt(raw, 10);
    const message = quantityTooHighMessage(
      { trackStock: line.available != null, stockQuantity: line.available ?? 0, label: line.label },
      next,
      line.productName,
    );
    setTooHigh(message ? { variantId: line.variantId, message } : null);
  }

  if (!cart.lines.length) {
    return (
      <div className="mt-10">
        <EmptyState title="Your cart is empty">
          <Link href="/shop" className={cn(buttonVariants({ variant: "shop" }), "mt-6 inline-flex px-8")}>
            Continue shopping
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_18rem]">
      <ul className="space-y-6">
        {cart.lines.map((line) => {
          const size = bottleSizeLabel({ label: line.label });
          const notice = problem?.variantId === line.variantId ? problem : null;
          const limit = tooHigh?.variantId === line.variantId ? tooHigh.message : null;
          return (
            <li key={line.variantId} className="flex gap-4 border-b border-espresso/10 pb-6">
              <div className="relative size-28 shrink-0 overflow-hidden bg-espresso/5">
                {line.imageUrl ? (
                  <Image
                    src={line.imageUrl}
                    alt={line.imageAlt || line.productName}
                    fill
                    sizes="112px"
                    preload
                    loading="eager"
                    fetchPriority="high"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/product/${line.productSlug}${size ? `?size=${size.replace(" ml", "")}` : ""}`} className="font-medium">
                  {`${line.productName}${size ? `, ${size}` : ""} x ${line.quantity}`}
                </Link>
                <p className="mt-2 text-sm text-taupe">
                  {line.quantity} × <Price amountMinor={line.unitMinor} currencyCode={cart.currencyCode} />
                </p>
                <Price
                  amountMinor={line.lineMinor}
                  currencyCode={cart.currencyCode}
                  className="mt-1 text-xl font-semibold text-espresso"
                />
                <form action={change} className="mt-3 flex flex-wrap items-center gap-3">
                  <input type="hidden" name="variantId" value={line.variantId} />
                  <label className="sr-only" htmlFor={`qty-${line.variantId}`}>
                    Quantity
                  </label>
                  <input
                    id={`qty-${line.variantId}`}
                    name="quantity"
                    type="number"
                    min={0}
                    max={line.maxQuantity}
                    defaultValue={line.quantity}
                    key={`${line.variantId}-${line.quantity}`}
                    aria-invalid={limit ? true : undefined}
                    aria-describedby={limit ? `qty-limit-${line.variantId}` : undefined}
                    onChange={(event) => noteQuantity(line, event.target.value)}
                    onInvalid={(event) => {
                      event.preventDefault();
                      noteQuantity(line, event.currentTarget.value);
                    }}
                    className="h-11 w-16 border border-espresso/15 px-2 text-sm"
                  />
                  <Button type="submit" variant="outline">
                    Update
                  </Button>
                  {limit ? (
                    <p id={`qty-limit-${line.variantId}`} role="alert" className="mt-2 basis-full text-sm text-red-800">
                      {limit}
                    </p>
                  ) : null}
                  {notice?.source === "update" && notice.state.fields?.quantity ? (
                    <p id="quantity-error" role="alert" className="mt-2 basis-full text-sm text-red-800">
                      {notice.state.fields.quantity}
                    </p>
                  ) : null}
                  {notice?.source === "update" && notice.state.error && !notice.state.fields?.quantity ? (
                    <p role="alert" className="mt-3 basis-full text-sm text-red-800">
                      {notice.state.error}
                    </p>
                  ) : null}
                </form>
                {line.available != null && line.quantity > line.available ? (
                  <p className="mt-2 text-sm text-red-800">
                    Only {line.available} of {line.productName} ({line.label}) {line.available === 1 ? "is" : "are"} available.
                  </p>
                ) : null}
                <form action={change}>
                  <input type="hidden" name="variantId" value={line.variantId} />
                  <input type="hidden" name="quantity" value="0" />
                  <button type="submit" className="mt-1 inline-flex min-h-11 items-center text-sm text-taupe">
                    Remove
                  </button>
                  {notice?.source === "remove" && notice.state.error ? (
                    <p role="alert" className="mt-3 text-sm text-red-800">
                      {notice.state.error}
                    </p>
                  ) : null}
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <aside className="luxe-panel h-fit p-6">
        <p className="text-sm text-taupe">Subtotal</p>
        <p className="mt-2 text-3xl font-semibold text-espresso">
          <Price amountMinor={cart.subtotalMinor} currencyCode={cart.currencyCode} />
        </p>
        <div className="mt-4">
          <DeliveryArea currencyCode={cart.currencyCode} onQuote={setAreaQuote} onPlace={setPlace} />
          <DeliveryFeeTable />
        </div>
        {areaQuote?.kind === "priced" ? (
          <p className="mt-3 flex justify-between text-sm">
            <span>Total</span>
            <Price amountMinor={cart.subtotalMinor + areaQuote.amountMinor} currencyCode={cart.currencyCode} />
          </p>
        ) : null}
        <p className="mt-3 text-sm leading-6 text-taupe">{deliveryPromise}</p>
        {quote && areaQuote?.kind !== "priced" ? (
          <a href={quote} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "whatsapp" }), "mt-4 flex")}>
            Get a delivery quote on WhatsApp
          </a>
        ) : null}
        <Link href="/checkout" className={cn(buttonVariants({ variant: "shop" }), "mt-6 flex")}>
          Checkout
        </Link>
        <Link href="/track" className="mt-4 inline-flex min-h-11 items-center text-sm text-taupe hover:text-espresso">
          Already ordered? Track your order
        </Link>
        <p className="mt-3 text-xs text-taupe">No account needed.</p>
      </aside>
    </div>
  );
}

function sizeMlFromLabel(label: string) {
  const match = label.match(/(\d+)\s*ml/i);
  return match ? Number(match[1]) : null;
}
