import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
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
  const placed = "lg:order-none lg:col-start-1";
  return (
    <section className="bg-ground text-on-dark">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 pb-16 pt-5 lg:grid-cols-2 lg:items-center lg:gap-x-16 lg:gap-y-5 lg:pb-32 lg:pt-14">
        {eyebrow ? (
          <p className={`hero-rise order-1 flex items-center gap-3 text-[12px] uppercase tracking-[0.22em] text-gold ${placed}`}>
            <span className="h-px w-8 bg-gold" aria-hidden />
            {eyebrow}
          </p>
        ) : null}
        <h1 className={`hero-rise order-2 font-serif text-[2.5rem] font-medium leading-[1.05] [animation-delay:80ms] md:text-[2.75rem] lg:text-[clamp(2.5rem,4vw,4.25rem)] ${placed}`}>
          {title.before}
          {title.gold ? <span className="italic text-gold">{title.gold}</span> : null}
          {title.after}
        </h1>
        <div className="hero-photo relative order-3 lg:order-none lg:col-start-2 lg:row-span-6 lg:row-start-1">
          <div className="rounded-[28px] border border-gold/40 p-2.5">
            <div className="relative aspect-[3/2] overflow-hidden rounded-[22px] bg-ground-deep">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                priority
                sizes="(min-width: 768px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-t from-ground-deep/55 to-transparent lg:block" aria-hidden />
              {featured && offer ? (
                <div className="absolute bottom-4 right-4 hidden w-full max-w-[min(240px,calc(100%-16rem))] rounded-2xl border border-gold/50 bg-ground-deep/80 p-3 backdrop-blur-md lg:block">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-gold">Featured</p>
                  <p className="mt-1 truncate font-serif text-base leading-tight">{featured.name}</p>
                  <p className="truncate text-sm text-muted-dark">{featured.brand}</p>
                  <p className="mt-1 text-sm">From {formatMoney(offer.priceMinor)}</p>
                  {offer.left != null ? <p className="text-sm text-gold">Only {offer.left} left</p> : null}
                  <Link href={`/product/${featured.slug}`} className="mt-1 inline-flex min-h-11 items-center text-[12px] uppercase tracking-[0.16em] text-gold">
                    View bottle
                  </Link>
                </div>
              ) : null}
              <Link
                href="/new"
                className="hero-lift absolute bottom-4 left-4 hidden min-h-11 items-center rounded-full border border-gold/60 bg-ground px-5 text-[12px] uppercase tracking-[0.16em] text-on-dark lg:inline-flex"
              >
                Shop new arrivals
              </Link>
            </div>
          </div>
          {featured && offer ? (
            <Link
              href={`/product/${featured.slug}`}
              data-featured-strip
              className="mt-3 flex h-16 items-center gap-3 rounded-2xl border border-gold/40 bg-ground-deep px-4 lg:hidden"
            >
              <span className="min-w-0 flex-1 truncate font-serif text-on-dark">{featured.name}</span>
              <span className="shrink-0 text-sm text-muted-dark">From {formatMoney(offer.priceMinor)}</span>
              <span className="text-gold" aria-hidden>→</span>
            </Link>
          ) : null}
        </div>
        <p className={`hero-rise order-4 max-w-[60ch] text-base leading-7 text-muted-dark [animation-delay:160ms] md:text-lg ${placed}`}>{subline}</p>
        <div className={`hero-rise order-5 flex flex-col gap-3 [animation-delay:240ms] sm:flex-row lg:pr-0 max-lg:pr-16 ${placed}`}>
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
          <div className={`hero-rise order-6 border-t border-gold/30 pt-5 [animation-delay:320ms] ${placed}`}>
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
          <p className={`hero-rise order-7 [animation-delay:400ms] ${placed}`}>
            <Link href={review.href} className="inline-flex min-h-11 items-center text-sm text-on-dark">
              ★ {review.average.toFixed(1)} from {review.count} verified {review.count === 1 ? "buyer" : "buyers"}
            </Link>
          </p>
        ) : null}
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
        {items.map((item) => {
          const Icon = TRUST_ICONS[item.title] ?? ShieldIcon;
          return (
            <li key={item.title} className="bg-snow px-4 py-5">
              <Icon />
              <p className="mt-3 text-sm font-medium text-espresso">{item.title}</p>
              <p className="mt-1 text-sm leading-5 text-taupe">{item.detail}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TrustSvg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-7 text-leaf" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      {children}
    </svg>
  );
}

function ShieldIcon() {
  return (
    <TrustSvg>
      <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </TrustSvg>
  );
}

function PinIcon() {
  return (
    <TrustSvg>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="12" cy="11" r="2" />
    </TrustSvg>
  );
}

function TruckIcon() {
  return (
    <TrustSvg>
      <path d="M3 7h11v8H3z" />
      <path d="M14 10h4l3 3v2h-7" />
      <circle cx="7" cy="17.5" r="1.5" />
      <circle cx="17" cy="17.5" r="1.5" />
    </TrustSvg>
  );
}

function ChatIcon() {
  return (
    <TrustSvg>
      <path d="M5 16.5 3.5 20 8 18h8a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v9.5Z" />
    </TrustSvg>
  );
}

const TRUST_ICONS: Record<string, () => ReactNode> = {
  "Authentic bottles": ShieldIcon,
  "Free pickup": PinIcon,
  "Delivery across Ghana": TruckIcon,
  "Order on WhatsApp": ChatIcon,
};

const HERO_COLLECTIONS = [
  { slug: "mens-fragrances", title: "For him" },
  { slug: "womens-fragrances", title: "For her" },
  { slug: "unisex-fragrances", title: "Unisex" },
  { slug: "oud-and-oriental", title: "Oud and oriental" },
  { slug: "bundle-deals", title: "Bundle deals" },
  { slug: "body-mist-and-beauty", title: "Body mist and beauty" },
];

export function HomeCollections({
  collections,
  products,
}: {
  collections: CatalogCollection[];
  products: CatalogProduct[];
}) {
  const usedPhotos = new Set<string>();
  const tiles = HERO_COLLECTIONS.flatMap((tile) => {
    const collection = collections.find((item) => item.slug === tile.slug);
    if (!collection) return [];
    const bottles = products.filter(
      (product) => product.status === "published" && product.collectionIds.includes(collection.id) && shopVariants(product).length > 0,
    );
    if (!bottles.length) return [];
    const photo = bottles.map((product) => primaryImage(product)?.url).find((url) => url && !usedPhotos.has(url)) ?? "";
    if (photo) usedPhotos.add(photo);
    return [{ ...tile, name: collection.name, href: `/collections/${collection.slug}`, photo }];
  });
  if (!tiles.length) return null;
  return (
    <section className="bg-ivory px-4 pb-4 pt-14">
      <div className="mx-auto max-w-7xl">
        <p className="text-center text-[12px] uppercase tracking-[0.22em] text-gold-ink">Shop by collection</p>
        <h2 className="mt-3 text-center font-serif text-3xl font-medium text-espresso lg:text-4xl">Find your signature scent</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {tiles.map((tile) => (
            <Link
              key={tile.slug}
              href={tile.href}
              className="hero-lift group relative flex min-h-44 w-[calc(50%-0.5rem)] overflow-hidden rounded-[20px] border border-transparent bg-ground bg-[radial-gradient(circle_at_100%_0%,rgba(201,164,92,0.22),transparent_46%)] p-5 text-on-dark hover:border-gold lg:w-[calc(25%-0.75rem)]"
            >
              {tile.photo ? (
                <span className="pointer-events-none absolute inset-y-0 right-0 w-1/2">
                  <Image src={tile.photo} alt="" fill sizes="(min-width: 1024px) 12vw, 25vw" className="object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-r from-ground to-transparent" aria-hidden />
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
