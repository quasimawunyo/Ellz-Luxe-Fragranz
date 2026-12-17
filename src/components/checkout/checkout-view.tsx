"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { placeOrderAction } from "@/app/actions/checkout";
import { FormGuard } from "@/components/forms/form-guard";
import { ActionForm, FieldError } from "@/components/forms/form-status";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { GHANA_REGIONS } from "@/lib/ghana";
import { CouponBox } from "@/components/checkout/coupon-box";
import { DeliveryFeeTable } from "@/components/checkout/delivery-fee-table";
import { deliveryQuoteText } from "@/components/checkout/delivery-area";
import { PickupDetails } from "@/components/layout/pickup-details";
import { deliveryQuoteAction } from "@/app/actions/delivery";
import type { DeliveryQuote } from "@/lib/delivery/fees";
import { bottleSizeLabel } from "@/lib/catalog/helpers";
import { formatMoney } from "@/lib/money";
import type { DeliveryMethod } from "@/lib/catalog/types";

type CheckoutLine = {
  variantId: string;
  productName: string;
  label: string;
  quantity: number;
  lineMinor: number;
};

export function CheckoutView({
  fullName,
  email,
  lines,
  subtotalMinor,
  currencyCode,
  deliveryMethods,
  couponCode,
  discountMinor,
  couponError,
  deliveryPromise,
  openingHours,
  initialQuote,
}: {
  fullName: string;
  email: string;
  lines: CheckoutLine[];
  subtotalMinor: number;
  currencyCode: string;
  deliveryMethods: DeliveryMethod[];
  couponCode: string | null;
  discountMinor: number;
  couponError: string | null;
  deliveryPromise: string;
  openingHours: string;
  initialQuote: DeliveryQuote;
}) {
  const [region, setRegion] = useState<(typeof GHANA_REGIONS)[number]>("Greater Accra");
  const [locality, setLocality] = useState("");
  const [deliveryMethodId, setDeliveryMethodId] = useState(deliveryMethods[0]?.id ?? "accra");
  const pickup = deliveryMethodId === "pickup";
  const goodsAfterDiscount = Math.max(0, subtotalMinor - discountMinor);
  const [quote, setQuote] = useState(initialQuote);
  const shown: DeliveryQuote = pickup ? { kind: "free", amountMinor: 0 } : quote;
  const payNow = formatMoney(goodsAfterDiscount, currencyCode);
  const place = locality.trim() || region;
  const paySentence = pickup
    ? `Pay ${payNow} now. Pickup at Ells Luxe Annex is free.`
    : shown.kind === "priced"
      ? `Pay ${payNow} now for the bottle. Delivery to ${place} is ${formatMoney(shown.amountMinor, currencyCode)}.`
      : `Pay ${payNow} now for the bottle. Delivery is agreed on WhatsApp before it is sent.`;

  useEffect(() => {
    let live = true;
    deliveryQuoteAction({ methodId: deliveryMethodId, region, locality }).then((next) => {
      if (live) setQuote(next);
    });
    return () => {
      live = false;
    };
  }, [deliveryMethodId, region, locality]);

  return (
    <>
      <p className="mt-3 max-w-xl text-sm text-taupe">{paySentence}</p>
      <div className="mt-4 max-w-xl">
        <DeliveryFeeTable />
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_20rem]">
      <ActionForm action={placeOrderAction} className="order-2 space-y-5 lg:order-none">
        <FormGuard />
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" required autoComplete="name" defaultValue={fullName} />
          <FieldError name="fullName" />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" defaultValue={email} />
          <FieldError name="email" />
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="024 000 0000" />
          <FieldError name="phone" />
        </div>
        <div>
          <Label htmlFor="region">Region</Label>
          <select
            id="region"
            name="region"
            required
            value={region}
            onChange={(event) => {
              const next = event.target.value as (typeof GHANA_REGIONS)[number];
              setRegion(next);
              if (deliveryMethodId === "accra" || deliveryMethodId === "national") {
                setDeliveryMethodId(next === "Greater Accra" ? "accra" : "national");
              }
            }}
            autoComplete="address-level1"
            className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base"
          >
            {GHANA_REGIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <FieldError name="region" />
        </div>
        <div>
          <Label htmlFor="locality">Locality / city</Label>
          <Input id="locality" name="locality" required autoComplete="address-level2" placeholder="East Legon" value={locality} onChange={(event) => setLocality(event.target.value)} />
          <FieldError name="locality" />
        </div>
        {pickup ? null : (
          <div>
            <Label htmlFor="addressLine">Street address</Label>
            <Input id="addressLine" name="addressLine" required autoComplete="street-address" />
            <FieldError name="addressLine" />
          </div>
        )}
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Delivery</legend>
          {deliveryMethods.map((method) => (
            <label key={method.id} className="flex cursor-pointer items-start gap-3 border border-espresso/10 p-3">
              <input
                type="radio"
                name="deliveryMethodId"
                value={method.id}
                required
                checked={deliveryMethodId === method.id}
                onChange={() => setDeliveryMethodId(method.id)}
              />
              <span>
                <span className="block font-medium">{method.label}</span>
                <span className="text-sm text-taupe">{method.description}</span>
                <span className="mt-1 block text-sm">
                  {method.id === deliveryMethodId
                    ? deliveryQuoteText(shown, currencyCode) === "Quoted on WhatsApp"
                      ? "Quoted for your location"
                      : deliveryQuoteText(shown, currencyCode)
                    : method.id === "pickup"
                      ? "Free"
                      : "Quoted for your location"}
                </span>
              </span>
            </label>
          ))}
          <FieldError name="deliveryMethodId" />
        </fieldset>
        <div>
          <Label htmlFor="notes">Order notes (optional)</Label>
          <Textarea id="notes" name="notes" />
          <FieldError name="notes" />
        </div>
        <Button type="submit" variant="shop" className="w-full scroll-mt-24 px-8 sm:w-auto">
          {`Pay ${payNow} now`}
        </Button>
        <p className="text-sm leading-6 text-taupe">
          <Link href="/authenticity" className="underline underline-offset-4">
            Authentic bottles
          </Link>
          . Opened fragrance is replaced only for a{" "}
          <Link href="/legal/returns" className="underline underline-offset-4">
            packing or sending error
          </Link>
          .
        </p>
      </ActionForm>
      <aside className="luxe-panel order-1 h-fit p-6 lg:order-none">
        <h2 className="text-lg font-semibold">Summary</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {lines.map((line) => (
            <li key={line.variantId} className="flex justify-between gap-3">
              <span>
                {`${line.productName}${bottleSizeLabel({ label: line.label }) ? `, ${bottleSizeLabel({ label: line.label })}` : ""} x ${line.quantity}`}
              </span>
              <Price amountMinor={line.lineMinor} currencyCode={currencyCode} />
            </li>
          ))}
        </ul>
        <p className="mt-6 flex justify-between border-t border-espresso/10 pt-4 text-sm">
          <span>Goods</span>
          <Price amountMinor={subtotalMinor} currencyCode={currencyCode} />
        </p>
        {discountMinor > 0 ? (
          <p className="mt-2 flex justify-between text-sm">
            <span>Goods after coupon</span>
            <Price amountMinor={goodsAfterDiscount} currencyCode={currencyCode} />
          </p>
        ) : null}
        <p className="mt-2 flex justify-between text-sm">
          <span>Delivery</span>
          <span>{shown.kind === "quoted" ? "Quoted for your location" : deliveryQuoteText(shown, currencyCode)}</span>
        </p>
        {shown.kind === "priced" ? (
          <p className="mt-2 flex justify-between text-sm">
            <span>Order total</span>
            <Price amountMinor={goodsAfterDiscount + shown.amountMinor} currencyCode={currencyCode} />
          </p>
        ) : null}
        <p className="mt-3 text-sm leading-6 text-taupe">{deliveryPromise}</p>
        <PickupDetails hours={openingHours} />
        <p className="mt-4 flex justify-between border-t border-espresso/10 pt-4 text-xl font-semibold text-espresso">
          <span>Pay now</span>
          <Price amountMinor={goodsAfterDiscount} currencyCode={currencyCode} />
        </p>
        {shown.kind === "priced" ? <p className="mt-2 text-sm text-taupe">This payment is for the bottle.</p> : null}
        <div className="mt-4">
          <CouponBox code={couponCode} discountMinor={discountMinor} currencyCode={currencyCode} error={couponError} />
        </div>
      </aside>
      </div>
    </>
  );
}
