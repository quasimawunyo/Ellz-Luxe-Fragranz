import Link from "next/link";
import type { StoreSettings } from "@/lib/catalog/types";
import { BrandLogo } from "@/components/brand/logo";
import { StoreContact, StoreSocials } from "@/components/layout/store-details";

const STOCKED_LINKS = [
  { slug: "bundle-deals", label: "Bundle deals" },
  { slug: "body-mist-and-beauty", label: "Body mist and beauty" },
];

export function Footer({
  settings,
  showSale = false,
  showGifts = false,
  stockedSlugs = [],
}: {
  settings: StoreSettings;
  showSale?: boolean;
  showGifts?: boolean;
  stockedSlugs?: string[];
}) {
  return (
    <footer className="mt-auto border-t border-gold bg-ground pb-20 text-on-dark lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
        <div className="md:grid md:grid-cols-4 md:gap-8">
          <div>
            <BrandLogo className="w-20 md:w-24" size={256} />
            <p className="mt-3 text-sm text-muted-dark">Dealers in authentic and original Middle Eastern, Arabian and niche perfumes in Pantang, Ghana.</p>
            <StoreContact settings={settings} compact onDark className="mt-2 text-sm text-muted-dark" />
            <StoreSocials settings={settings} onDark compact />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-x-4 md:col-span-3 md:mt-0 md:gap-8">
            <div>
              <p className="text-sm font-medium">Shop</p>
              <ul className="mt-2 space-y-0 text-sm text-muted-dark [&_a]:inline-flex [&_a]:min-h-11 md:[&_a]:min-h-8 [&_a]:items-center [&_a]:hover:text-gold">
                <li><Link href="/shop">All products</Link></li>
                <li><Link href="/collections">Collections</Link></li>
                <li><Link href="/new">New arrivals</Link></li>
                {showSale ? <li><Link href="/sale">Flash sales</Link></li> : null}
                {showGifts ? <li><Link href="/collections/gift-and-discovery-sets">Gifts</Link></li> : null}
                <li><Link href="/brands">Brands</Link></li>
                {STOCKED_LINKS.filter((item) => stockedSlugs.includes(item.slug)).map((item) => (
                  <li key={item.slug}><Link href={`/collections/${item.slug}`}>{item.label}</Link></li>
                ))}
                {settings.brandOfTheMonth ? (
                  <li><Link href={`/shop?brand=${encodeURIComponent(settings.brandOfTheMonth)}`}>Brand of the month</Link></li>
                ) : null}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Help</p>
              <ul className="mt-2 space-y-0 text-sm text-muted-dark [&_a]:inline-flex [&_a]:min-h-11 md:[&_a]:min-h-8 [&_a]:items-center [&_a]:hover:text-gold">
                <li><Link href="/contact">Contact</Link></li>
                <li><Link href="/track">Track order</Link></li>
                <li><Link href="/authenticity">Authenticity</Link></li>
                <li><Link href="/legal/shipping">Shipping</Link></li>
                <li><Link href="/legal/returns">Returns</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">About</p>
              <ul className="mt-2 space-y-0 text-sm text-muted-dark [&_a]:inline-flex [&_a]:min-h-11 md:[&_a]:min-h-8 [&_a]:items-center [&_a]:hover:text-gold">
                <li><Link href="/about">Our story</Link></li>
                <li><Link href="/faq">FAQ</Link></li>
                <li><Link href="/legal/privacy">Privacy</Link></li>
                <li><Link href="/legal/terms">Terms</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-gold/30 text-xs text-muted-dark">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-4 py-3 text-center md:flex-row md:justify-between md:text-left lg:pr-24">
          <p>© {new Date().getFullYear()} EllzLuxe Fragranz</p>
          <p>Powered by Vantage Bridge Technologies</p>
        </div>
      </div>
    </footer>
  );
}
