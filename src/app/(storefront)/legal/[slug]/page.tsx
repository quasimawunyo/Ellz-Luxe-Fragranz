import { notFound } from "next/navigation";
import { DeliveryFeeTable } from "@/components/checkout/delivery-fee-table";
import { PickupDetails } from "@/components/layout/pickup-details";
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
      {slug === "shipping" ? (
        <>
          <div className="mt-8">
            <DeliveryFeeTable />
          </div>
          <PickupDetails hours={settings.openingHours} />
        </>
      ) : null}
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
      {slug === "returns" ? <ReturnsDraft /> : null}
      {slug === "privacy" ? <p className="mt-6 leading-8">Reviews show your first name and last initial.</p> : null}
      {slug === "privacy" ? <PrivacyDraft /> : null}
      {slug === "terms" ? <TermsDraft /> : null}
    </div>
  );
}

function Draft({ children }: { children: string }) {
  return <p className="mt-3 text-sm text-taupe">{children}</p>;
}

function TermsDraft() {
  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="font-serif text-2xl">Pricing errors</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          If a bottle is listed at a price that is obviously wrong, we may cancel the order and refund the full amount, even after payment has been taken.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Cancellations</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          You can ask us to cancel an order on WhatsApp or by email before it is sent. We can also cancel an order, including one placed at a wrong price, and we will tell you when we do.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Refunds</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          A refund is paid back to the same mobile money wallet or card used to pay, within [X] working days.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Business details</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          Legal name [LEGAL BUSINESS NAME]. Ells Luxe Annex, Pantang, Accra, Ghana. WhatsApp 0593634512. Email info@ellzluxefragranz.com.
        </p>
      </section>
      <p className="leading-8">Last updated: 17 December 2026. [DRAFT - Quasi to review]</p>
    </div>
  );
}

function PrivacyDraft() {
  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="font-serif text-2xl">Who handles customer data</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          Moolre takes the payment. Vercel hosts the website. Supabase stores the shop database and customer accounts. The Ask us assistant keeps the conversation in your browser until you leave or refresh the page. The message is sent to Groq to write a reply and is not saved in the shop database.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">What we collect and why</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          We collect your name, email, phone, delivery area, and order so we can take payment, pack the bottle, and reply to you. We keep it for [X] months.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Cookies and browser storage</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-8">
          <li>elf_cart and elf_cart_id remember the bottles in your cart.</li>
          <li>elf_coupon remembers a coupon code during checkout.</li>
          <li>elf_placed_orders remembers order numbers placed in this browser so the confirmation page can open.</li>
          <li>elf_orders is used only when the shop is not connected to the database.</li>
          <li>elf_stock is used only for the demo stock overlay.</li>
          <li>Supabase sign-in cookies, with names that start with sb- and end in auth-token, keep you signed in.</li>
          <li>This browser stores elf-theme for light or dark, elf_likes for saved bottles, elf_waiting for the restock list, and elf-install-never and elf-install-later for the install prompt.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Your rights</h2>
        <Draft>[DRAFT - Quasi to review]</Draft>
        <p className="mt-3 leading-8">
          Under Ghana&apos;s Data Protection Act, 2012 (Act 843), you can ask to see, correct, or delete the personal data we hold about you. Email info@ellzluxefragranz.com or WhatsApp 0593634512. This page is a draft for the shop owner to review. It is not final legal advice.
        </p>
      </section>
      <p className="leading-8">Data Protection Commission registration: [DPC REG NO.]</p>
      <p className="mt-3 leading-8">Last updated: 17 December 2026. [DRAFT - Quasi to review]</p>
    </div>
  );
}

function ReturnsDraft() {
  return (
    <div className="mt-10 space-y-3 leading-8">
      <Draft>[DRAFT - Quasi to review]</Draft>
      <p>Tell us about a damaged or wrong item within [X] days of delivery.</p>
      <p>We need a photo or an unboxing video.</p>
      <p>Who pays return delivery: [X].</p>
      <p>A refund is paid back to the same mobile money wallet or card, within [X] working days.</p>
    </div>
  );
}
