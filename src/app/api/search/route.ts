import { primaryImage, searchHaystack } from "@/lib/catalog/helpers";
import { getPublishedProducts } from "@/lib/catalog/queries";

export async function GET(request: Request) {
  const needle = new URL(request.url).searchParams.get("q")?.trim().toLowerCase().slice(0, 80) ?? "";
  if (!needle) {
    return Response.json({ hits: [] }, { headers: { "Cache-Control": "public, max-age=60" } });
  }
  const products = await getPublishedProducts();
  const hits = [];
  for (const product of products) {
    if (!searchHaystack(product).includes(needle)) continue;
    const image = primaryImage(product);
    hits.push({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      imageUrl: image?.url ?? null,
    });
    if (hits.length === 8) break;
  }
  return Response.json(
    { hits },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
