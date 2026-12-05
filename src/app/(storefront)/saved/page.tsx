import { SavedShelves } from "@/components/saved/saved-shelves";
import { isDiscounted } from "@/lib/catalog/helpers";
import { getPublishedProducts } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const metadata = pageMetadata({ title: "Saved", description: PAGE_DESCRIPTIONS.saved, path: "/saved", index: false });

export default async function SavedPage() {
  const products = await getPublishedProducts();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-serif text-4xl">Saved</h1>
      <p className="mt-3 max-w-xl text-taupe">Likes live on this device. Restock notices need an email.</p>
      <div className="mt-10">
        <SavedShelves products={products} saleRunning={products.some(isDiscounted)} />
      </div>
    </div>
  );
}
