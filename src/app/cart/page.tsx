import Image from "next/image";
import Link from "next/link";
import { updateCartAction } from "@/app/actions/cart";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ActionForm, FieldError } from "@/components/forms/form-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/states";
import { resolveCart } from "@/lib/cart/store";
import { bottleSizeLabel } from "@/lib/catalog/helpers";
import { getStoreSettings } from "@/lib/catalog/queries";
import { deliveryQuoteMessage } from "@/lib/shop-copy";
import { whatsappHref } from "@/lib/whatsapp";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "Cart",
  description: PAGE_DESCRIPTIONS.cart,
  path: "/cart",
  index: false,
});

export default async function CartPage() {
  const [cart, settings] = await Promise.all([resolveCart(), getStoreSettings()]);
  const quote = whatsappHref(
    settings.contactPhone,
    deliveryQuoteMessage(cart.lines.map((line) => ({ name: line.productName, sizeMl: sizeMlFromLabel(line.label) }))),
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "Cart" }]} />
      <h1 className="mt-6 font-serif text-4xl">Cart</h1>
      {!cart.lines.length ? (
        <div className="mt-10">
            <EmptyState title="Your cart is empty">
            <Link href="/shop" className={cn(buttonVariants({ variant: "shop" }), "mt-6 inline-flex px-8")}>
              Continue shopping
            </Link>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_18rem]">
          <ul className="space-y-6">
            {cart.lines.map((line) => {
              const size = bottleSizeLabel({ label: line.label });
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
                    className="mt-1 text-xl font-semibold text-leaf"
                  />
                  <ActionForm action={updateCartAction} className="mt-3 flex flex-wrap items-center gap-3">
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
                      className="h-11 w-16 border border-espresso/15 px-2 text-sm"
                    />
                    <Button type="submit" variant="outline">
                      Update
                    </Button>
                    <FieldError name="quantity" className="basis-full" />
                  </ActionForm>
                  {line.available != null && line.quantity > line.available ? (
                    <p className="mt-2 text-sm text-red-800">
                      Only {line.available} of {line.productName} ({line.label}) {line.available === 1 ? "is" : "are"} available.
                    </p>
                  ) : null}
                  <ActionForm action={updateCartAction}>
                    <input type="hidden" name="variantId" value={line.variantId} />
                    <input type="hidden" name="quantity" value="0" />
                    <button type="submit" className="mt-1 inline-flex min-h-11 items-center text-sm text-taupe">
                      Remove
                    </button>
                  </ActionForm>
                </div>
              </li>
              );
            })}
          </ul>
          <aside className="luxe-panel h-fit p-6">
            <p className="text-sm text-taupe">Subtotal</p>
            <p className="mt-2 text-3xl font-semibold text-leaf">
              <Price amountMinor={cart.subtotalMinor} currencyCode={cart.currencyCode} />
            </p>
            <p className="mt-3 text-sm leading-6 text-taupe">{settings.deliveryPromise}</p>
            {quote ? (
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
      )}
    </div>
  );
}

function sizeMlFromLabel(label: string) {
  const match = label.match(/(\d+)\s*ml/i);
  return match ? Number(match[1]) : null;
}
