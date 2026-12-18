import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CheckoutView } from "@/components/checkout/checkout-view";
import { EmptyState } from "@/components/ui/states";
import { resolveCart } from "@/lib/cart/store";
import { couponDiscount, findCoupon, readCouponCode } from "@/lib/coupons";
import { getStoreSettings, getVariantById } from "@/lib/catalog/queries";
import { getAuthContext } from "@/lib/auth/session";
import Link from "next/link";
import { quoteDelivery } from "@/lib/delivery/fees";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Checkout in Ghana",
  description: PAGE_DESCRIPTIONS.checkout,
  path: "/checkout",
  index: false,
});

export default async function CheckoutPage() {
  const [cart, settings, auth] = await Promise.all([
    resolveCart(),
    getStoreSettings(),
    getAuthContext(),
  ]);

  if (!cart.lines.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="sr-only">Checkout</h1>
        <EmptyState title="Your cart is empty">
          <Link href="/shop" className="underline">
            Continue shopping
          </Link>
        </EmptyState>
      </div>
    );
  }

  const savedCode = await readCouponCode();
  let couponCode: string | null = null;
  let discountMinor = 0;
  let couponError: string | null = null;
  if (savedCode) {
    const coupon = await findCoupon(savedCode);
    if (!coupon || "missing" in coupon) {
      couponError = "Coupons are not ready yet.";
    } else {
      const lines = await Promise.all(
        cart.lines.map(async (line) => {
          const match = await getVariantById(line.variantId);
          return {
            lineMinor: line.lineMinor,
            onSale: Boolean(match && match.variant.compareAtMinor && match.variant.compareAtMinor > match.variant.priceMinor),
          };
        }),
      );
      const quote = couponDiscount(coupon, lines);
      if ("error" in quote) couponError = quote.error;
      else {
        couponCode = quote.code;
        discountMinor = quote.discountMinor;
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/cart", label: "Cart" }, { label: "Checkout" }]} />
      <h1 className="mt-6 font-serif text-4xl">Checkout</h1>
      <CheckoutView
        fullName={auth.profile?.full_name ?? ""}
        email={auth.email ?? ""}
        lines={cart.lines.map((line) => ({
          variantId: line.variantId,
          productName: line.productName,
          label: line.label,
          quantity: line.quantity,
          lineMinor: line.lineMinor,
        }))}
        subtotalMinor={cart.subtotalMinor}
        currencyCode={cart.currencyCode}
        deliveryMethods={settings.deliveryMethods}
        couponCode={couponCode}
        discountMinor={discountMinor}
        couponError={couponError}
        deliveryPromise={settings.deliveryPromise}
        openingHours={settings.openingHours}
        initialQuote={quoteDelivery({
          methodId: settings.deliveryMethods[0]?.id ?? "accra",
          region: "Greater Accra",
          locality: "",
          fees: settings.deliveryFees,
        })}
      />
    </div>
  );
}
