import type { Metadata } from "next";
import { env } from "@/lib/env";

const SHARE_IMAGE = `${env.siteUrl}/images/og-share.jpg`;
const SHARE_ALT = "EllzLuxe Fragranz perfume bottles lined up at the boutique";

export function pageMetadata(input: {
  title?: string;
  absoluteTitle?: string;
  description: string;
  path: string;
  image?: string;
  index?: boolean;
}): Metadata {
  const image = input.image ?? SHARE_IMAGE;
  const images = input.image
    ? [{ url: image, alt: "Perfume bottles at EllzLuxe Fragranz" }]
    : [{ url: SHARE_IMAGE, width: 1200, height: 630, alt: SHARE_ALT }];
  const socialTitle = input.absoluteTitle ?? input.title ?? "EllzLuxe Fragranz";
  const metadata: Metadata = {
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      title: socialTitle,
      description: input.description,
      url: input.path,
      siteName: "EllzLuxe Fragranz",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: input.description,
      images,
    },
  };
  if (input.absoluteTitle) metadata.title = { absolute: input.absoluteTitle };
  else if (input.title) metadata.title = input.title;
  if (input.index === false) metadata.robots = { index: false, follow: true };
  return metadata;
}
