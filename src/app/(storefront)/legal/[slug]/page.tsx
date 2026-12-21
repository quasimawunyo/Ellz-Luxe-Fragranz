import { notFound } from "next/navigation";
import { DeliveryFeeTable } from "@/components/checkout/delivery-fee-table";
import { PickupDetails } from "@/components/layout/pickup-details";
import { getStoreSettings } from "@/lib/catalog/queries";
import { deliveryFeesReady } from "@/lib/delivery/zones";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const revalidate = 300;

export function generateStaticParams() {
  return [{ slug: "privacy" }, { slug: "terms" }, { slug: "shipping" }, { slug: "returns" }];
}

const PAGES = {
  privacy: { title: "Privacy policy", key: "privacyNote" as const },
  terms: { title: "Terms and conditions", key: "termsNote" as const },
  shipping: { title: "Delivery across Ghana", key: "shippingNote" as const },
  returns: { title: "Returns and replacements", key: "returnsNote" as const },
};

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
          {deliveryFeesReady() ? (
            <div className="mt-8">
              <DeliveryFeeTable />
            </div>
          ) : null}
          <PickupDetails hours={settings.openingHours} />
        </>
      ) : null}
      {slug === "returns" ? <ReturnsDraft /> : null}
      {slug === "privacy" ? <p className="mt-6 leading-8">Reviews show your first name and last initial.</p> : null}
      {slug === "privacy" ? <PrivacyDraft /> : null}
      {slug === "terms" ? <TermsDraft /> : null}
    </div>
  );
}

function TermsDraft() {
  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="font-serif text-2xl">Pricing errors</h2>
        <p className="mt-3 leading-8">
          If a bottle is listed at a price that is obviously wrong, we may cancel the order and refund the full amount, even after payment has been taken.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Cancellations</h2>
        <p className="mt-3 leading-8">
          You can ask us to cancel an order on WhatsApp or by email before it is sent. We can also cancel an order, including one placed at a wrong price, and we will tell you when we do.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Refunds</h2>
        <p className="mt-3 leading-8">
          A refund is paid back to the same mobile money wallet or card used to pay. Ask us on WhatsApp 0593634512 or email info@ellzluxefragranz.com.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Business details</h2>
        <p className="mt-3 leading-8">
          EllzLuxe Fragranz, Ells Luxe Annex, Pantang, Accra, Ghana. WhatsApp 0593634512. Email info@ellzluxefragranz.com.
        </p>
      </section>
      <p className="leading-8">Last updated: 21 December 2026.</p>
    </div>
  );
}

function PrivacyDraft() {
  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="font-serif text-2xl">Who handles customer data</h2>
        <p className="mt-3 leading-8">
          Moolre takes the payment. Vercel hosts the website. Supabase stores the shop database and customer accounts. The Ask us assistant keeps the conversation in your browser until you leave or refresh the page. The message is sent to Groq to write a reply and is not saved in the shop database.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">What we collect and why</h2>
        <p className="mt-3 leading-8">
          We collect your name, email, phone, delivery area, and order so we can take payment, pack the bottle, and reply to you. Ask us on WhatsApp 0593634512 or email info@ellzluxefragranz.com if you want to know what we hold.
        </p>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Cookies and browser storage</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-8">
          <li>The cart cookies remember the bottles you add.</li>
          <li>A coupon cookie remembers a code during checkout.</li>
          <li>An order cookie lets the confirmation page open in this browser.</li>
          <li>Sign-in cookies keep you signed in to your account.</li>
          <li>This browser can also remember light or dark mode, saved bottles, the restock list, and whether you hid the install prompt.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-2xl">Your rights</h2>
        <p className="mt-3 leading-8">
          Under Ghana&apos;s Data Protection Act, 2012 (Act 843), you can ask to see, correct, or delete the personal data we hold about you. Email info@ellzluxefragranz.com or WhatsApp 0593634512. This page is not final legal advice.
        </p>
      </section>
      <p className="mt-3 leading-8">Last updated: 21 December 2026.</p>
    </div>
  );
}

function ReturnsDraft() {
  return (
    <div className="mt-10 space-y-3 leading-8">
      <p>Send a photo or an unboxing video of a damaged or wrong bottle.</p>
      <p>Ask us on WhatsApp who pays return delivery.</p>
      <p>A refund is paid back to the same mobile money wallet or card used to pay.</p>
    </div>
  );
}
