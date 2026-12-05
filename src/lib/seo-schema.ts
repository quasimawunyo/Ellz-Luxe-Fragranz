import type { StoreSettings } from "@/lib/catalog/types";
import { DELIVERY_PROMISE } from "@/lib/shop-copy";
import { ghanaWaDigits } from "@/lib/whatsapp";
import { HOME_DESCRIPTION } from "@/lib/seo-copy";

function origin(siteUrl: string) {
  return siteUrl.replace(/\/$/, "");
}

export function breadcrumbJsonLd(siteUrl: string, items: { href?: string; label: string }[]) {
  const base = origin(siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: item.href === "/" ? `${base}/` : `${base}${item.href}` } : {}),
    })),
  };
}

export function storeJsonLd(
  siteUrl: string,
  settings: Pick<StoreSettings, "contactEmail" | "contactPhone" | "instagramUrl" | "tiktokUrl" | "aboutStory" | "deliveryPromise">,
) {
  const base = origin(siteUrl);
  const digits = ghanaWaDigits(settings.contactPhone);
  const sameAs = [settings.instagramUrl, settings.tiktokUrl].filter((url) => url.startsWith("https://"));
  return {
    "@type": "Store",
    name: "EllzLuxe Fragranz",
    url: base,
    image: "https://images.ellzluxefragranz.com/images/story.jpg",
    description: settings.aboutStory.trim() || HOME_DESCRIPTION,
    slogan: settings.deliveryPromise.trim() || DELIVERY_PROMISE,
    email: settings.contactEmail.trim() || undefined,
    telephone: digits.startsWith("233") ? `+${digits}` : undefined,
    currenciesAccepted: "GHS",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Ells Luxe Annex",
      addressLocality: "Pantang",
      addressCountry: "GH",
    },
    areaServed: { "@type": "Country", name: "Ghana" },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteJsonLd(siteUrl: string) {
  const base = origin(siteUrl);
  return {
    "@type": "WebSite",
    name: "EllzLuxe Fragranz",
    url: base,
    potentialAction: {
      "@type": "SearchAction",
      target: `${base}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function homeJsonLd(
  siteUrl: string,
  settings: Pick<StoreSettings, "contactEmail" | "contactPhone" | "instagramUrl" | "tiktokUrl" | "aboutStory" | "deliveryPromise">,
) {
  return {
    "@context": "https://schema.org",
    "@graph": [storeJsonLd(siteUrl, settings), websiteJsonLd(siteUrl)],
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
