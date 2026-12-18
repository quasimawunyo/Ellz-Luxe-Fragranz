import { CartBoard } from "@/components/cart/cart-board";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { resolveCart } from "@/lib/cart/store";
import { getStoreSettings } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Your cart in Ghana",
  description: PAGE_DESCRIPTIONS.cart,
  path: "/cart",
  index: false,
});

export default async function CartPage() {
  const [cart, settings] = await Promise.all([resolveCart(), getStoreSettings()]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "Cart" }]} />
      <h1 className="mt-6 font-serif text-4xl">Cart</h1>
      <CartBoard initial={cart} deliveryPromise={settings.deliveryPromise} phone={settings.contactPhone} />
    </div>
  );
}
