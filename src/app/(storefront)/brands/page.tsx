import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "Perfume brands in Ghana",
  description: PAGE_DESCRIPTIONS.brands,
  path: "/brands",
});

export default function BrandsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { label: "Brands" }]} />
      <h1 className="mt-6 font-serif text-4xl">Brands</h1>
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-5">
        {HOUSE_BRANDS.map((brand) => (
          <li key={brand.slug}>
            <Link href={`/brands/${brand.slug}`} aria-label={brand.name} className="flex min-h-32 items-center justify-center rounded-2xl border border-espresso/10 bg-ivory px-3 py-5">
              {brand.logo ? (
                <Image
                  src={brand.logo}
                  alt={brand.name}
                  width={180}
                  height={72}
                  unoptimized
                  className="h-16 w-full object-contain sm:h-20"
                />
              ) : (
                <span className="font-serif text-xl leading-tight">{brand.name}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
