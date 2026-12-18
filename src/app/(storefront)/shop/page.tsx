import { Suspense } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ShopBrowser } from "@/components/shop/shop-browser";
import { getCategories, getCollections, getPublishedProducts, getStoreSettings } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "Shop perfumes in Ghana",
  description: PAGE_DESCRIPTIONS.shop,
  path: "/shop",
});

export default async function ShopPage() {
  const [products, collections, categories, settings] = await Promise.all([
    getPublishedProducts(),
    getCollections(),
    getCategories(),
    getStoreSettings(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "Shop" }]} />
      <h1 className="mt-8 font-serif text-4xl">Shop</h1>
      <Suspense fallback={<p className="mt-10 text-sm text-taupe">Loading bottles.</p>}>
        <ShopBrowser products={products} collections={collections} categories={categories} settings={settings} />
      </Suspense>
    </div>
  );
}
