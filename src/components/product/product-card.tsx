"use client";

import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog/types";
import { previewCartLine } from "@/lib/cart/preview";
import { isDiscounted, isNewProduct, primaryImage, shopVariants } from "@/lib/catalog/helpers";
import { isSoldOut } from "@/lib/stock";
import { buttonVariants } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { QuickAdd } from "@/components/product/quick-add";
import { LikeButton } from "@/components/product/like-button";
import { WaitlistButton } from "@/components/product/waitlist-button";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  saleRunning = false,
  dense = false,
}: {
  product: CatalogProduct;
  saleRunning?: boolean;
  dense?: boolean;
}) {
  const image = primaryImage(product);
  const variants = shopVariants(product);
  const variant = [...variants].sort((a, b) => a.priceMinor - b.priceMinor)[0];
  const several = variants.length > 1;
  const soldOut = !variants.length || variants.every((item) => isSoldOut(item));
  const badge = soldOut ? "Sold out" : saleRunning && isDiscounted(product) ? "Sale" : saleRunning && isNewProduct(product) ? "New" : null;
  const line = variant
    ? previewCartLine({
        variant,
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        imageUrl: image?.url,
        imageAlt: image?.alt,
      })
    : undefined;

  return (
    <article className="group">
      <div className="relative">
        <Link href={`/product/${product.slug}`} prefetch className="block">
          <div className="relative aspect-square overflow-hidden bg-espresso/5">
            {image ? (
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 86vw"
                className="object-cover"
              />
            ) : null}
          </div>
        </Link>
        {badge ? (
          <span
            className={cn(
              "absolute left-3 top-3 px-2 py-1 text-xs",
              soldOut ? "bg-red-800 text-white" : "bg-white text-espresso",
            )}
          >
            {badge}
          </span>
        ) : null}
        <LikeButton
          productId={product.id}
          name={product.name}
          className="absolute right-2 top-2 size-11 rounded-full bg-white/90 text-espresso hover:bg-white sm:right-3 sm:top-3"
        />
        <div className="absolute inset-x-3 bottom-3 hidden opacity-0 transition group-hover:opacity-100 lg:block lg:group-hover:opacity-100">
          {soldOut ? (
            <WaitlistButton productId={product.id} wide />
          ) : several ? (
            <Link href={`/product/${product.slug}`} className={cn(buttonVariants({ variant: "shop" }), "w-full")}>
              Add to cart
            </Link>
          ) : variant ? (
            <QuickAdd variantId={variant.id} wide line={line} />
          ) : null}
        </div>
      </div>
      <p className="mt-3 text-[13px] tracking-normal text-taupe">{product.brand}</p>
      <h3 className={cn("mt-1 font-serif leading-snug", dense ? "text-base" : "text-lg sm:text-xl")}>
        <Link
          href={`/product/${product.slug}`}
          prefetch
          className="relative after:absolute after:-inset-y-3 after:inset-x-0 after:content-['']"
        >
          {product.name}
        </Link>
      </h3>
      {product.isDemonstration ? <p className="mt-1 text-xs text-taupe">Tester</p> : null}
      {variant ? (
        <div className="mt-3">
          {variant.sizeMl ? <p className="text-sm text-taupe">{variant.sizeMl} ml{several ? " and other sizes" : ""}</p> : null}
          <Price
            amountMinor={variant.priceMinor}
            compareAtMinor={variant.compareAtMinor}
            className={cn(
              "font-semibold tracking-tight text-espresso",
              dense ? "text-lg xl:text-xl" : "text-xl sm:text-[1.75rem]",
            )}
          />
          {product.reviewCount ? (
            <p className="mt-1 text-sm text-taupe">★ {product.reviewAverage?.toFixed(1)} ({product.reviewCount})</p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-3 lg:hidden">
        {soldOut ? (
          <WaitlistButton productId={product.id} wide />
        ) : several ? (
          <Link href={`/product/${product.slug}`} className={cn(buttonVariants({ variant: "shop" }), "w-full")}>
            Add to cart
          </Link>
        ) : variant ? (
          <QuickAdd variantId={variant.id} wide line={line} />
        ) : null}
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  className,
  viewAllHref,
  saleRunning = false,
  dense = false,
}: {
  products: CatalogProduct[];
  className?: string;
  viewAllHref?: string;
  saleRunning?: boolean;
  dense?: false | "wide" | "sidebar";
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:gap-y-12",
        dense === "wide"
          ? "md:grid-cols-3 lg:grid-cols-5"
          : dense === "sidebar"
            ? "md:grid-cols-3 lg:grid-cols-5 max-[1139px]:lg:grid-cols-4"
            : viewAllHref
              ? "lg:grid-cols-4"
              : "lg:grid-cols-3",
        className,
      )}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} saleRunning={saleRunning} dense={Boolean(dense)} />
      ))}
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className="flex h-full min-h-48 items-center justify-center border border-espresso/15 px-5 text-sm hover:border-espresso"
        >
          <p>View all perfumes</p>
        </Link>
      ) : null}
    </div>
  );
}
