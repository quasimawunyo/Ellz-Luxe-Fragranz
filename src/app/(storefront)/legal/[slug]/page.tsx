import { notFound } from "next/navigation";
import { getStoreSettings } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

const PAGES = {
  privacy: { title: "Privacy policy", key: "privacyNote" as const },
  terms: { title: "Terms and conditions", key: "termsNote" as const },
  shipping: { title: "Delivery across Ghana", key: "shippingNote" as const },
  returns: { title: "Returns and replacements", key: "returnsNote" as const },
};

const DAMAGED_SENTENCE = "We replace or make right a bottle we sent in error or that arrived damaged.";
const OPENED_SENTENCE = "Opened fragrance is not refunded except for a packing or sending error on our side.";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug as keyof typeof PAGES];
  const descriptions = {
    privacy: PAGE_DESCRIPTIONS.privacy,
    terms: PAGE_DESCRIPTIONS.terms,
    shipping: PAGE_DESCRIPTIONS.shipping,
    returns: PAGE_DESCRIPTIONS.returns,
  };
  if (!page) return { title: "Legal" };
  return pageMetadata({
    title: page.title,
    description: descriptions[slug as keyof typeof descriptions],
    path: `/legal/${slug}`,
  });
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug as keyof typeof PAGES];
  if (!page) notFound();
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-serif text-4xl">{page.title}</h1>
      {slug === "shipping" ? <p className="mt-8 leading-8">{settings.deliveryPromise}</p> : null}
      <p className={slug === "shipping" ? "mt-6 leading-8" : "mt-8 leading-8"}>{settings[page.key]}</p>
      {slug === "returns" && settings.returnsNote.includes(DAMAGED_SENTENCE) ? (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">Damaged or wrong items</h2>
          <p className="mt-3 leading-8">{DAMAGED_SENTENCE}</p>
        </section>
      ) : null}
      {slug === "returns" && settings.returnsNote.includes(OPENED_SENTENCE) ? (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">Opened bottles</h2>
          <p className="mt-3 leading-8">{OPENED_SENTENCE}</p>
        </section>
      ) : null}
      {slug === "privacy" ? <p className="mt-6 leading-8">Reviews show your first name and last initial.</p> : null}
    </div>
  );
}
