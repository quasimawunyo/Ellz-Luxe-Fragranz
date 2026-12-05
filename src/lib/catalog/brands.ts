export type HouseBrand = {
  slug: string;
  name: string;
  logo?: string;
};

export const HOUSE_BRANDS: HouseBrand[] = [
  { slug: "amaran", name: "Amaran", logo: "https://images.ellzluxefragranz.com/images/brands/amaran.png" },
  { slug: "armaf", name: "Armaf", logo: "https://images.ellzluxefragranz.com/images/brands/armaf.png" },
  { slug: "dolce-gabbana", name: "Dolce & Gabbana" },
  { slug: "fragrance-world", name: "Fragrance World", logo: "https://images.ellzluxefragranz.com/images/brands/fragrance-world.png" },
  { slug: "jean-antoine", name: "Jean Antoine" },
  { slug: "kaly", name: "Kaly" },
  { slug: "khadlaj", name: "Khadlaj", logo: "https://images.ellzluxefragranz.com/images/brands/khadlaj.png" },
  { slug: "laffair", name: "L'affair", logo: "https://images.ellzluxefragranz.com/images/brands/laffair.png" },
  { slug: "lattafa", name: "Lattafa", logo: "https://images.ellzluxefragranz.com/images/brands/lattafa.png" },
  { slug: "rasasi", name: "Rasasi" },
];

export function getHouseBrand(slugOrName: string | undefined) {
  if (!slugOrName) return undefined;
  const needle = slugOrName.trim().toLowerCase();
  return HOUSE_BRANDS.find(
    (brand) => brand.slug === needle || brand.name.toLowerCase() === needle,
  );
}

export function brandMatches(productBrand: string, slugOrName: string) {
  const house = getHouseBrand(slugOrName);
  if (house) return productBrand.toLowerCase() === house.name.toLowerCase();
  return productBrand.toLowerCase() === slugOrName.trim().toLowerCase();
}
