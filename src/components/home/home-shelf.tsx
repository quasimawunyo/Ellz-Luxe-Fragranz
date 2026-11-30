"use client";

import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog/types";
import { previewCartLine } from "@/lib/cart/preview";
import { primaryImage, shopVariants } from "@/lib/catalog/helpers";
import { isSoldOut } from "@/lib/stock";
import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuickAdd } from "@/components/product/quick-add";
import { LikeButton } from "@/components/product/like-button";
import { WaitlistButton } from "@/components/product/waitlist-button";
import { cn } from "@/lib/utils";

export function HomeShelf({ products }: { products: CatalogProduct[] }) {
  if (!products.length) return null;
  return (
    <div className="home-shelf">
      {products.map((product) => (
        <div key={product.id}>
          <ShelfCard product={product} />
        </div>
      ))}
    </div>
  );
}

function ShelfCard({ product }: { product: CatalogProduct }) {
  const image = primaryImage(product);
  const variants = shopVariants(product);
  const variant = [...variants].sort((a, b) => a.priceMinor - b.priceMinor)[0];
  const several = variants.length > 1;
  const soldOut = !variants.length || variants.every((item) => isSoldOut(item));
  const onSale = variant != null && variant.compareAtMinor != null && variant.compareAtMinor > variant.priceMinor;
  const href = `/product/${product.slug}`;

  function cartAction() {
    if (soldOut) return <WaitlistButton productId={product.id} wide className="min-h-11" />;
    if (several) {
      return (
        <Link href={href} className={cn(buttonVariants({ variant: "shop" }), "w-full")}>
          Add to cart
        </Link>
      );
    }
    if (variant) {
      return (
        <QuickAdd
          variantId={variant.id}
          wide
          line={previewCartLine({
            variant,
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            imageUrl: image?.url,
            imageAlt: image?.alt,
          })}
        />
      );
    }
    return null;
  }

  return (
    <article className="group flex h-full flex-col">
      <div className="relative">
        <Link href={href} prefetch className="block">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-espresso/5">
            {image ? (
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 1200px) 20vw, 44vw"
                className="object-cover"
              />
            ) : null}
          </div>
        </Link>
        {onSale ? (
          <span className="absolute left-2 top-2 rounded-full bg-red-800 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-gold">
            Sale
          </span>
        ) : null}
        <LikeButton
          productId={product.id}
          name={product.name}
          className="absolute right-1.5 top-1.5 size-11 rounded-full bg-white/90 text-espresso hover:bg-white"
        />
        <div className="absolute inset-x-3 bottom-3 hidden opacity-0 transition group-hover:opacity-100 lg:block">
          {cartAction()}
        </div>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <Link href={href} prefetch className="block">
          <p className="text-[11px] uppercase tracking-[0.16em] text-taupe">{product.brand}</p>
          <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] font-serif text-base leading-snug">{product.name}</h3>
          <p className="mt-1 min-h-4 text-xs text-taupe">
            {variant?.sizeMl ? `${variant.sizeMl} ml${several ? " and other sizes" : ""}` : product.isDemonstration ? "Tester" : ""}
          </p>
          {variant ? (
            <Price
              amountMinor={variant.priceMinor}
              compareAtMinor={variant.compareAtMinor}
              className="mt-2 text-base font-semibold text-leaf [&_.line-through]:text-sm [&_.line-through]:font-normal"
            />
          ) : (
            <span className="mt-2 block min-h-6" />
          )}
        </Link>
        <div className="mt-auto pt-3 lg:hidden">{cartAction()}</div>
      </div>
    </article>
  );
}
