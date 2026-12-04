import { getFaqs, getPublishedProducts, getStoreSettings } from "@/lib/catalog/queries";
import { env } from "@/lib/env";
import { llmsText } from "@/lib/seo-geo";

export async function GET() {
  const [products, settings, faqs] = await Promise.all([getPublishedProducts(), getStoreSettings(), getFaqs()]);
  return new Response(llmsText({ siteUrl: env.siteUrl, settings, products, faqs }), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
