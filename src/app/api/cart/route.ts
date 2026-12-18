import { resolveCart } from "@/lib/cart/store";
import { EMPTY_CART } from "@/components/cart/cart-live";

export const dynamic = "force-dynamic";

export async function GET() {
  const cart = await resolveCart().catch(() => EMPTY_CART);
  return Response.json(cart, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
