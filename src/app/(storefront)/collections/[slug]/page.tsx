import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductGrid } from "@/components/product/product-card";
import { isDiscounted } from "@/lib/catalog/helpers";
import { getCollectionProducts, getPublishedProducts } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { collectionMetaDescription } from "@/lib/seo-copy";
import { getCollections } from "@/lib/catalog/queries";

export const revalidate = 300;

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { collection, products } = await getCollectionProducts(slug);
  if (!collection || products.length === 0) return { title: "Collection" };
  const withPlace = `${collection.name} in Ghana`;
  return pageMetadata({
    title: withPlace.length <= 39 ? withPlace : collection.name,
    description: collectionMetaDescription(collection.description),
    path: `/collections/${collection.slug}`,
    image: collection.imageUrl,
  });
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ collection, products }, published] = await Promise.all([getCollectionProducts(slug), getPublishedProducts()]);
  if (!collection || products.length === 0) notFound();
  const saleRunning = published.some(isDiscounted);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/collections", label: "Collections" },
          { label: collection.name },
        ]}
      />
      <h1 className="mt-6 font-serif text-4xl">{collection.name}</h1>
      <p className="mt-3 max-w-2xl text-taupe">{collection.description}</p>
      <div className="mt-12">
        {products.length ? (
          <ProductGrid
            products={products}
            saleRunning={saleRunning}
            className="grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-12"
          />
        ) : (
          <p>No bottles in this collection yet.</p>
        )}
      </div>
    </div>
  );
}
