import { picturesForFlashSales } from "@/components/home/flash-sales";
import { isDiscounted, primaryImage, takeUniqueBottles } from "@/lib/catalog/helpers";
import type { CatalogProduct } from "@/lib/catalog/types";
import { homeNewArrivals } from "@/lib/home-hero";

function pathOf(product: CatalogProduct) {
  return `/product/${product.slug}`;
}

/**
 * The same rows the homepage shows: new arrivals, best sellers, the hero bottle, and flash sales.
 * Best sellers skip the five newest bottles, matching the home page.
 */
export function shopShelves(products: CatalogProduct[]) {
  const featured = products.filter((product) => product.featured);
  const discounted = products.filter(isDiscounted);
  const seenIds = new Set<string>();
  const seenPictures = new Set<string>();
  const pictureOf = (product: CatalogProduct) => primaryImage(product)?.url;
  const newest = [...products].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const arrivals = homeNewArrivals(products, 10);
  takeUniqueBottles(newest, seenIds, seenPictures, pictureOf, 5);
  const bestsellers = takeUniqueBottles(featured, seenIds, seenPictures, pictureOf, 5);
  const flash = takeUniqueBottles(picturesForFlashSales(discounted, discounted.length), seenIds, seenPictures, pictureOf);

  return {
    newArrivals: arrivals.map(pathOf),
    bestsellers: bestsellers.map(pathOf),
    flashSales: flash.map(pathOf),
    featuredOffer: featured[0] ? pathOf(featured[0]) : undefined,
  };
}
