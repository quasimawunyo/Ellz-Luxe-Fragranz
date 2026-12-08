export type HouseBrand = {
  slug: string;
  name: string;
  logo?: string;
  wideLogo?: true;
};

export const HOUSE_BRANDS: HouseBrand[] = [
  { slug: "amaran", name: "Amaran", logo: "/images/brands/amaran.png", wideLogo: true },
  { slug: "armaf", name: "Armaf", logo: "/images/brands/armaf.png", wideLogo: true },
  { slug: "dolce-gabbana", name: "Dolce & Gabbana", logo: "/images/brands/dolce-gabbana.png", wideLogo: true },
  { slug: "fragrance-world", name: "Fragrance World", logo: "/images/brands/fragrance-world.png", wideLogo: true },
  { slug: "jean-antoine", name: "Jean Antoine", logo: "/images/brands/jean-antoine.png", wideLogo: true },
  { slug: "kaly", name: "Kaly", logo: "/images/brands/kaly.png", wideLogo: true },
  { slug: "khadlaj", name: "Khadlaj", logo: "/images/brands/khadlaj.png", wideLogo: true },
  { slug: "laffair", name: "L'affair", logo: "/images/brands/laffair.png", wideLogo: true },
  { slug: "lattafa", name: "Lattafa", logo: "/images/brands/lattafa.png", wideLogo: true },
  { slug: "rasasi", name: "Rasasi", logo: "/images/brands/rasasi.png", wideLogo: true },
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
