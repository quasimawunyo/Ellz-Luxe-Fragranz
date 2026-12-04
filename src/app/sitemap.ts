import type { MetadataRoute } from "next";
import { HOUSE_BRANDS } from "@/lib/catalog/brands";
import { isDiscounted, stockedCollections } from "@/lib/catalog/helpers";
import { getCollections, getPublishedProducts } from "@/lib/catalog/queries";
import { env } from "@/lib/env";

function url(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: `${env.siteUrl}${path}`,
    changeFrequency: "weekly",
    ...(lastModified ? { lastModified } : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([getPublishedProducts(), getCollections()]);
  const onSale = products.some(isDiscounted);
  const stocked = stockedCollections(collections, products);
  const staticPaths = [
    "",
    "/shop",
    "/new",
    ...(onSale ? ["/sale"] : []),
    "/track",
    "/brands",
    "/collections",
    "/about",
    "/authenticity",
    "/contact",
    "/faq",
    "/legal/privacy",
    "/legal/terms",
    "/legal/shipping",
    "/legal/returns",
  ];
  return [
    ...staticPaths.map((path) => url(path)),
    ...products.map((product) => url(`/product/${product.slug}`, product.createdAt)),
    ...stocked.map((collection) => url(`/collections/${collection.slug}`)),
    ...HOUSE_BRANDS.map((brand) => url(`/brands/${brand.slug}`)),
  ];
}
