import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductGrid } from "@/components/product/product-card";
import { EmptyState } from "@/components/ui/states";
import { getPublishedProducts } from "@/lib/catalog/queries";
import { homepageNewArrivals, isDiscounted } from "@/lib/catalog/helpers";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "New arrivals in Accra",
  description: PAGE_DESCRIPTIONS.new,
  path: "/new",
});

export default async function NewArrivalsPage() {
  const published = await getPublishedProducts();
  const products = homepageNewArrivals(published);
  const saleRunning = published.some(isDiscounted);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "New arrivals" }]} />
      <h1 className="mt-8 font-serif text-4xl">New arrivals</h1>
      <div className="mt-10">
        {products.length ? (
          <ProductGrid products={products} saleRunning={saleRunning} dense="wide" />
        ) : (
          <EmptyState title="No new bottles right now">
            <Link href="/shop">Shop all perfumes</Link>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
