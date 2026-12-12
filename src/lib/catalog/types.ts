import type { DeliveryFee } from "@/lib/delivery/fees";

export type ProductStatus = "draft" | "published" | "archived";

export type ProductImage = {
  id: string;
  url: string;
  alt: string;
  position: number;
};

export type ProductVariant = {
  id: string;
  sku: string;
  label: string;
  sizeMl: number | null;
  visible?: boolean;
  priceMinor: number;
  compareAtMinor: number | null;
  costPriceMinor?: number | null;
  stock: number;
  trackStock: boolean;
  stockQuantity: number;
  lowStockThreshold: number | null;
};

export type FragranceNotes = {
  top: string[];
  heart: string[];
  base: string[];
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  brand: string;
  concentration: string | null;
  categoryId: string;
  categoryName?: string;
  collectionIds: string[];
  audience?: "him" | "her" | "unisex" | null;
  scentFamilies?: string[];
  reviewAverage?: number | null;
  reviewCount?: number;
  featured: boolean;
  newArrival: boolean;
  status: ProductStatus;
  isDemonstration: boolean;
  notes: FragranceNotes;
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
};

export type CatalogCollection = {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
};

export type DeliveryMethod = {
  id: string;
  label: string;
  amountMinor: number;
  description: string;
};

export type StoreSettings = {
  announcement: string;
  contactEmail: string;
  contactPhone: string;
  location: string;
  instagramUrl: string;
  tiktokUrl: string;
  snapchatHandle: string;
  momoNumber: string;
  momoMerchantId: string;
  bankName: string;
  bankAccount: string;
  currencyCode: string;
  shippingNote: string;
  returnsNote: string;
  privacyNote: string;
  termsNote: string;
  aboutStory: string;
  deliveryPromise: string;
  authenticityNote: string;
  scentFamilies: string[];
  brandOfTheMonth: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubline: string;
  heroPrimaryLabel: string;
  heroSecondaryLabel: string;
  heroImageUrl: string;
  heroImageAlt: string;
  deliveryMethods: DeliveryMethod[];
  deliveryFees: DeliveryFee[];
  openingHours: string;
  authenticityCheck: string;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  requiresOwnerReview: boolean;
};
