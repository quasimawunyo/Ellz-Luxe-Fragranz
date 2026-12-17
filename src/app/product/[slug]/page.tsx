import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductGallery } from "@/components/product/gallery";
import { ProductGrid } from "@/components/product/product-card";
import { PurchaseForm } from "@/components/product/purchase-form";
import { bottleSizeLabel, primaryImage, shelfDescription, shopVariants } from "@/lib/catalog/helpers";
import { forLabel, scentSlug } from "@/lib/shop-copy";
import { productMetaDescription, productMetaTitle } from "@/lib/seo-copy";
import { isSoldOut } from "@/lib/stock";
import { getDiscountedProducts, getProductBySlug, getRelated, getStoreSettings } from "@/lib/catalog/queries";
import { averageRating } from "@/lib/reviews/text";
import { listApprovedReviews } from "@/lib/reviews/store";
import { pageMetadata } from "@/lib/seo";
import { env } from "@/lib/env";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const description = productMetaDescription(product);
  const image = primaryImage(product);
  const sizes = shopVariants(product).flatMap((variant) => (variant.sizeMl ? [variant.sizeMl] : []));
  const title = productMetaTitle({
    brand: product.brand,
    name: product.name,
    sizeMl: sizes.length ? Math.min(...sizes) : null,
  });
  return pageMetadata({
    absoluteTitle: title,
    description,
    path: `/product/${product.slug}`,
    image: image?.url,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ size?: string }>;
}) {
  const { slug } = await params;
  const { size: sizeQuery } = await searchParams;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [related, settings, reviews, nonce] = await Promise.all([
    getRelated(product),
    getStoreSettings(),
    listApprovedReviews(product.id),
    headers().then((value) => value.get("x-nonce") ?? undefined),
  ]);
  const rating = averageRating(reviews.map((review) => review.rating));
  const variants = shopVariants(product);
  const requested = Number(sizeQuery);
  const variant = variants.find((item) => item.sizeMl === requested) ?? variants[0];
  const description = shelfDescription(product);
  const size = bottleSizeLabel(variant);
  const origin = env.siteUrl.replace(/\/$/, "");
  const productUrl = `${origin}/product/${product.slug}`;
  const absolute = (url: string) => (url.startsWith("http") ? url : `${origin}${url.startsWith("/") ? url : `/${url}`}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: productUrl,
    description,
    brand: { "@type": "Brand", name: product.brand },
    image: product.images.map((image) => absolute(image.url)),
    ...(rating != null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.toFixed(1),
            reviewCount: reviews.length,
          },
          review: reviews.map((review) => ({
            "@type": "Review",
            name: review.title || undefined,
            reviewBody: review.body,
            datePublished: review.createdAt.slice(0, 10),
            author: { "@type": "Person", name: review.displayName },
            reviewRating: { "@type": "Rating", ratingValue: String(review.rating), bestRating: "5" },
          })),
        }
      : {}),
    offers: variants.map((item) => ({
      "@type": "Offer",
      sku: item.sku,
      url: productUrl,
      priceCurrency: "GHS",
      price: (item.priceMinor / 100).toFixed(2),
      availability: isSoldOut(item) ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      ...(product.isDemonstration ? {} : { itemCondition: "https://schema.org/NewCondition" }),
      seller: { "@type": "Organization", name: "EllzLuxe Fragranz" },
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 lg:py-10">
      <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/shop", label: "Shop" },
          { label: product.name },
        ]}
      />
      <div className="mt-4 grid gap-8 lg:mt-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images} name={product.name} />
        <div>
          {product.isDemonstration ? (
            <p className="text-sm text-taupe">Tester</p>
          ) : null}
          <h1 className="mt-2 font-serif text-4xl">{product.name}</h1>
          {product.audience || product.scentFamilies?.length ? (
            <p className="mt-3 text-sm text-taupe">
              {[
                product.audience ? `For ${forLabel(product.audience).toLowerCase()}` : "",
                ...(product.scentFamilies ?? []).map((family) => settings.scentFamilies.find((name) => scentSlug(name) === family) ?? family.replaceAll("-", " ")),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-taupe">
            {[product.brand, product.concentration, size].filter(Boolean).join(", ")}
          </p>
          <p className="mt-6 max-w-lg leading-7 text-espresso/80">{description}</p>
          <PurchaseForm
            variants={variants}
            selectedId={variant?.id ?? ""}
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            currencyCode={settings.currencyCode}
            deliveryPromise={settings.deliveryPromise}
            shopPhone={settings.contactPhone}
          />
          {product.notes.top.length || product.notes.heart.length || product.notes.base.length ? (
            <dl className="mt-10 space-y-4 border-t border-espresso/10 pt-8 text-sm">
              {product.notes.top.length ? (
                <div>
                  <dt className="text-sm text-taupe">Top notes</dt>
                  <dd>{product.notes.top.join(", ")}</dd>
                </div>
              ) : null}
              {product.notes.heart.length ? (
                <div>
                  <dt className="text-sm text-taupe">Heart notes</dt>
                  <dd>{product.notes.heart.join(", ")}</dd>
                </div>
              ) : null}
              {product.notes.base.length ? (
                <div>
                  <dt className="text-sm text-taupe">Base notes</dt>
                  <dd>{product.notes.base.join(", ")}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <div className="mt-8 space-y-3 text-sm leading-7 text-taupe">
            <p>{settings.returnsNote}</p>
          </div>
        </div>
      </div>
      {reviews.length && rating != null ? (
        <section className="mt-16 max-w-2xl">
          <h2 className="font-serif text-3xl">Reviews</h2>
          <p className="mt-3 text-sm text-taupe">
            {rating.toFixed(1)} out of 5 · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </p>
          <ul className="mt-6 space-y-6">
            {reviews.map((review) => (
              <li key={review.id} className="border-t border-espresso/10 pt-6">
                <p className="text-sm">{review.rating} out of 5 · Verified buyer</p>
                <p className="mt-1 text-sm text-taupe">
                  {review.displayName}
                  {review.sizeLabel ? ` · ${review.sizeLabel}` : ""}
                </p>
                {review.title ? <p className="mt-3 font-medium">{review.title}</p> : null}
                <p className="mt-2 leading-7">{review.body}</p>
                {review.reply ? <p className="mt-3 text-sm text-taupe">EllzLuxe Fragranz: {review.reply}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {related.length ? (
        <section className="mt-20">
          <h2 className="font-serif text-3xl">More bottles</h2>
          <div className="mt-8">
            <ProductGrid products={related} saleRunning={(await getDiscountedProducts()).length > 0} />
          </div>
        </section>
      ) : null}
      <p className="mt-10 text-sm">
        <Link href="/shop">Back to shop</Link>
      </p>
    </div>
  );
}
