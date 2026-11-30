import Image from "next/image";
import Link from "next/link";
import { featuredBottleOffer, heroHeadlineParts } from "@/lib/home-hero";
import { primaryImage, shopVariants } from "@/lib/catalog/helpers";
import type { CatalogCollection, CatalogProduct } from "@/lib/catalog/types";
import { formatMoney } from "@/lib/money";
import { formatGhanaPhone } from "@/lib/whatsapp";

export function HomeHero({
  eyebrow,
  headline,
  subline,
  primaryLabel,
  secondaryLabel,
  imageUrl,
  imageAlt,
  whatsappHref,
  brands,
  review,
  featured,
}: {
  eyebrow: string;
  headline: string;
  subline: string;
  primaryLabel: string;
  secondaryLabel: string;
  imageUrl: string;
  imageAlt: string;
  whatsappHref: string | null;
  brands: { name: string; href: string }[];
  review: { average: number; count: number; href: string } | null;
  featured: CatalogProduct | null;
}) {
  const title = heroHeadlineParts(headline);
  const offer = featured ? featuredBottleOffer(featured) : null;
  return (
    <section className="bg-ground text-on-dark">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-24 pt-8 lg:grid-cols-2 lg:gap-16 lg:pb-32 lg:pt-14">
        <div>
          {eyebrow ? (
            <p className="hero-rise flex items-center gap-3 text-[12px] uppercase tracking-[0.22em] text-gold">
              <span className="h-px w-8 bg-gold" aria-hidden />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="hero-rise mt-5 font-serif text-[clamp(2.5rem,4vw,4.25rem)] font-medium leading-[1.05] [animation-delay:80ms]">
            {title.before}
            {title.gold ? <span className="italic text-gold">{title.gold}</span> : null}
            {title.after}
          </h1>
          <p className="hero-rise mt-5 max-w-[60ch] text-base leading-7 text-muted-dark [animation-delay:160ms] lg:text-lg">{subline}</p>
          <div className="hero-rise mt-8 flex flex-col gap-3 [animation-delay:240ms] sm:flex-row">
            <Link
              href="/shop"
              className="hero-lift inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gold px-7 text-sm font-medium text-ground sm:w-auto"
            >
              {primaryLabel}
              <span aria-hidden>→</span>
            </Link>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                className="hero-lift inline-flex min-h-[52px] w-full items-center justify-center rounded-full border border-gold px-7 text-sm text-on-dark sm:w-auto"
              >
                {secondaryLabel}
              </a>
            ) : null}
          </div>
          {brands.length ? (
            <div className="hero-rise mt-8 border-t border-gold/30 pt-5 [animation-delay:320ms]">
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {brands.map((brand) => (
                  <li key={brand.href}>
                    <Link href={brand.href} className="inline-flex min-h-11 items-center text-[12px] uppercase tracking-[0.18em] text-muted-dark hover:text-gold">
                      {brand.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {review ? (
            <p className="hero-rise mt-4 [animation-delay:400ms]">
              <Link href={review.href} className="inline-flex min-h-11 items-center text-sm text-on-dark">
                ★ {review.average.toFixed(1)} from {review.count} verified {review.count === 1 ? "buyer" : "buyers"}
              </Link>
            </p>
          ) : null}
        </div>
        <div className="hero-photo relative">
          <div className="rounded-[28px] border border-gold/40 p-2.5">
            <div className="relative aspect-[3/2] overflow-hidden rounded-[22px] bg-ground-deep">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ground-deep/80 to-transparent" aria-hidden />
              {featured && offer ? (
                <div className="absolute bottom-3 left-3 max-w-56 rounded-2xl border border-gold/50 bg-ground-deep/75 p-3 backdrop-blur-md">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-gold">Featured</p>
                  <p className="mt-1 font-serif text-lg leading-tight">{featured.name}</p>
                  <p className="text-sm text-muted-dark">{featured.brand}</p>
                  <p className="mt-1 text-sm">From {formatMoney(offer.priceMinor)}</p>
                  {offer.left != null ? <p className="text-sm text-gold">Only {offer.left} left</p> : null}
                  <Link href={`/product/${featured.slug}`} className="mt-2 inline-flex min-h-11 items-center text-[12px] uppercase tracking-[0.16em] text-gold">
                    View bottle
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
          <Link
            href="/new"
            className="hero-lift absolute -bottom-[18px] left-6 hidden min-h-11 items-center rounded-full border border-gold/60 bg-ground px-5 text-[12px] uppercase tracking-[0.16em] text-on-dark lg:inline-flex"
          >
            Shop new arrivals
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomeTrust({ location, phone }: { location: string; phone: string }) {
  const items = [
    { title: "Authentic bottles", detail: "See and smell them in person" },
    location ? { title: "Free pickup", detail: location } : null,
    { title: "Delivery across Ghana", detail: "Fee quoted on WhatsApp" },
    phone ? { title: "Order on WhatsApp", detail: formatGhanaPhone(phone) } : null,
  ].filter((item): item is { title: string; detail: string } => Boolean(item));
  return (
    <section className="relative z-10 -mt-11 px-4" aria-label="Shop promises">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_rgba(13,18,15,0.12)] lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.title} className="bg-snow px-4 py-5">
            <LeafIcon />
            <p className="mt-3 text-sm font-medium text-espresso">{item.title}</p>
            <p className="mt-1 text-sm leading-5 text-taupe">{item.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 text-leaf" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M5 19c8 0 14-8 14-14-6 0-14 6-14 14Z" />
      <path d="M8 16c2-3 5-6 9-8" />
    </svg>
  );
}

const HERO_COLLECTIONS = [
  { slug: "mens-fragrances", title: "For him" },
  { slug: "womens-fragrances", title: "For her" },
  { slug: "unisex-fragrances", title: "Unisex" },
  { slug: "oud-and-oriental", title: "Oud and oriental" },
];

export function HomeCollections({
  collections,
  products,
}: {
  collections: CatalogCollection[];
  products: CatalogProduct[];
}) {
  const tiles = HERO_COLLECTIONS.flatMap((tile) => {
    const collection = collections.find((item) => item.slug === tile.slug);
    if (!collection) return [];
    const bottles = products.filter(
      (product) => product.status === "published" && product.collectionIds.includes(collection.id) && shopVariants(product).length > 0,
    );
    if (!bottles.length) return [];
    const photo = bottles.map((product) => primaryImage(product)?.url).find(Boolean) ?? "";
    return [{ ...tile, name: collection.name, href: `/collections/${collection.slug}`, photo }];
  });
  if (!tiles.length) return null;
  return (
    <section className="bg-ivory px-4 pb-4 pt-14">
      <div className="mx-auto max-w-7xl">
        <p className="text-center text-[12px] uppercase tracking-[0.22em] text-gold-ink">Shop by collection</p>
        <h2 className="mt-3 text-center font-serif text-3xl font-medium text-espresso lg:text-4xl">Find your signature scent</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map((tile) => (
            <Link
              key={tile.slug}
              href={tile.href}
              className="hero-lift group relative flex min-h-44 overflow-hidden rounded-[20px] border border-transparent bg-ground p-5 text-on-dark hover:border-gold"
            >
              <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(201,164,92,0.22),transparent_58%)]" aria-hidden />
              {tile.photo ? (
                <span className="pointer-events-none absolute inset-y-0 right-0 w-1/2">
                  <Image src={tile.photo} alt="" fill sizes="(min-width: 1024px) 12vw, 25vw" className="object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-r from-ground to-ground/20" aria-hidden />
                </span>
              ) : null}
              <span className="relative flex flex-col">
                <span className="font-serif text-2xl leading-tight">{tile.title}</span>
                <span className="mt-2 text-sm text-muted-dark">{tile.name}</span>
                <span className="mt-auto pt-6 text-[12px] uppercase tracking-[0.16em] text-gold">Shop now</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
