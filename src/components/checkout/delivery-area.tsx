"use client";

import { useEffect, useState } from "react";
import { deliveryQuoteAction } from "@/app/actions/delivery";
import { Label } from "@/components/ui/input";
import { GHANA_REGIONS, type GhanaRegion } from "@/lib/ghana";
import type { DeliveryQuote } from "@/lib/delivery/fees";
import { formatMoney } from "@/lib/money";

export function deliveryQuoteText(quote: DeliveryQuote, currencyCode: string) {
  if (quote.kind === "free") return "Free";
  if (quote.kind === "priced") return formatMoney(quote.amountMinor, currencyCode);
  return "Quoted on WhatsApp";
}

export function DeliveryArea({
  currencyCode,
  onQuote,
  onPlace,
}: {
  currencyCode: string;
  onQuote?: (quote: DeliveryQuote | null) => void;
  onPlace?: (place: { region: string; area: string }) => void;
}) {
  const [region, setRegion] = useState<GhanaRegion>("Greater Accra");
  const [locality, setLocality] = useState("");
  const [quote, setQuote] = useState<DeliveryQuote | null>(null);

  useEffect(() => {
    let live = true;
    const methodId = region === "Greater Accra" ? "accra" : "national";
    deliveryQuoteAction({ methodId, region, locality }).then((next) => {
      if (live) setQuote(next);
    });
    return () => {
      live = false;
    };
  }, [region, locality]);

  useEffect(() => {
    onQuote?.(quote);
  }, [onQuote, quote]);

  useEffect(() => {
    onPlace?.({ region, area: locality });
  }, [onPlace, region, locality]);

  return (
    <div className="space-y-3 text-sm">
      <div>
        <Label htmlFor="delivery-region">Delivery region</Label>
        <select
          id="delivery-region"
          value={region}
          onChange={(event) => setRegion(event.target.value as GhanaRegion)}
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base"
        >
          {GHANA_REGIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="delivery-area">Area</Label>
        <input
          id="delivery-area"
          value={locality}
          onChange={(event) => setLocality(event.target.value)}
          placeholder="East Legon"
          className="min-h-11 w-full border border-espresso/15 bg-white px-3 text-base"
        />
      </div>
      <p>
        Delivery: {quote ? deliveryQuoteText(quote, currencyCode) : "Quoted on WhatsApp"}
      </p>
      <p className="text-taupe">Pickup at Ells Luxe Annex is free.</p>
    </div>
  );
}
