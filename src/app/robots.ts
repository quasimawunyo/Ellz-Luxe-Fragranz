import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/checkout", "/cart", "/login", "/signup", "/forgot-password", "/saved", "/review", "/api"],
    },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
