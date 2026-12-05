"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { quantityTooHighMessage } from "@/lib/stock";
import { cn } from "@/lib/utils";

export function QuantitySelector({
  name = "quantity",
  defaultValue = 1,
  max = 6,
  disabled = false,
  productName = "This item",
  label = "",
  trackStock = false,
  stockQuantity = 0,
}: {
  name?: string;
  defaultValue?: number;
  max?: number;
  disabled?: boolean;
  productName?: string;
  label?: string;
  trackStock?: boolean;
  stockQuantity?: number;
}) {
  const [value, setValue] = useState(defaultValue);
  const [notice, setNotice] = useState<string | null>(null);
  const ceiling = Math.max(0, max);
  const variant = { trackStock, stockQuantity, label };

  function choose(next: number) {
    const message = quantityTooHighMessage(variant, next, productName);
    if (message) {
      setNotice(message);
      return;
    }
    setNotice(null);
    setValue(Math.max(1, next));
  }

  return (
    <div>
      <div className={cn("inline-flex items-center border border-espresso/20", disabled && "opacity-50")}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Decrease quantity"
          disabled={disabled}
          onClick={() => choose(value - 1)}
        >
          -
        </Button>
        <input
          name={name}
          type="number"
          min={1}
          max={ceiling}
          value={value}
          disabled={disabled}
          onChange={(event) => {
            const next = Number.parseInt(event.target.value, 10);
            if (!Number.isFinite(next)) return;
            choose(next);
          }}
          aria-invalid={notice ? true : undefined}
          aria-describedby={notice ? "quantity-limit" : undefined}
          className="w-12 border-0 bg-transparent text-center text-base md:text-sm"
          aria-label="Quantity"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Increase quantity"
          disabled={disabled || value >= ceiling}
          onClick={() => choose(value + 1)}
        >
          +
        </Button>
      </div>
      {notice ? (
        <p id="quantity-limit" role="alert" className="mt-2 text-sm text-red-800">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
