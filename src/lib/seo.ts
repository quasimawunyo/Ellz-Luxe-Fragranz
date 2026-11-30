import type { Metadata } from "next";

const SHARE_IMAGE = "/images/og-share.jpg";
const SHARE_ALT = "EllzLuxe Fragranz perfume bottles lined up at the boutique";

export function pageMetadata(input: {
  title?: string;
  description: string;
  path: string;
  image?: string;
  index?: boolean;
}): Metadata {
  const image = input.image ?? SHARE_IMAGE;
  const images = input.image
    ? [{ url: image, alt: "Perfume bottles at EllzLuxe Fragranz" }]
    : [{ url: SHARE_IMAGE, width: 1200, height: 630, alt: SHARE_ALT }];
  const metadata: Metadata = {
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title ?? "EllzLuxe Fragranz",
      description: input.description,
      url: input.path,
      images,
    },
    twitter: {
      card: "summary_large_image",
      images,
    },
  };
  if (input.title) metadata.title = input.title;
  if (input.index === false) metadata.robots = { index: false, follow: true };
  return metadata;
}
