import Link from "next/link";
import { getStoreSettings } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "Authenticity in Ghana",
  description: PAGE_DESCRIPTIONS.authenticity,
  path: "/authenticity",
});

export default async function AuthenticityPage() {
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 leading-8">
      <h1 className="font-serif text-4xl">Authenticity</h1>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">Where the bottles come from</h2>
        <p className="mt-4">{settings.authenticityNote}</p>
      </section>
      {settings.authenticityCheck ? (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">How to check a box and batch code</h2>
          <p className="mt-4 whitespace-pre-line">{settings.authenticityCheck}</p>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="font-serif text-2xl">If you doubt a bottle</h2>
        <p className="mt-4">You can visit Ells Luxe Annex, Pantang, and see the bottle.</p>
        <p className="mt-4">Authentic bottles. Opened fragrance is replaced only for a packing or sending error.</p>
        <p className="mt-4">
          <Link href="/legal/returns" className="underline underline-offset-4">
            Returns and replacements
          </Link>
        </p>
      </section>
      <p className="mt-10">
        <Link href="/about" className="underline underline-offset-4">
          About the shop
        </Link>
      </p>
    </div>
  );
}
