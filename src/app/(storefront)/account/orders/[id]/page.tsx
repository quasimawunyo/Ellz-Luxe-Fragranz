import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { canViewOrder } from "@/lib/auth/roles";
import { getOrderById } from "@/lib/orders/store";
import { bottleSizeLabel, orderShippingIsQuoted } from "@/lib/catalog/helpers";
import { Price } from "@/components/ui/price";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return pageMetadata({
    title: "Order",
    description: "One order from your EllzLuxe Fragranz account, with the bottles, delivery, and payment status.",
    path: `/account/orders/${id}`,
    index: false,
  });
}

export default async function AccountOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthContext();
  if (!auth.user) redirect("/login");
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();
  if (
    !canViewOrder({
      orderUserId: order.userId,
      orderGuestEmail: order.email,
      actorUserId: auth.user.id,
      actorEmail: auth.email,
      actorRole: auth.role,
    })
  ) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-serif text-4xl">{order.orderNumber}</h1>
      <p className="mt-3 text-taupe">
        Payment {order.paymentStatus} · Fulfillment {order.fulfillmentStatus}
      </p>
      <ul className="mt-8 space-y-2 text-sm">
        {order.items.map((item) => (
          <li key={item.sku} className="flex justify-between">
            <span>
              {`${item.productName}${bottleSizeLabel({ label: item.variantLabel }) ? `, ${bottleSizeLabel({ label: item.variantLabel })}` : ""} x ${item.quantity}`}
            </span>
            <Price amountMinor={item.unitPriceMinor * item.quantity} currencyCode={order.currencyCode} />
          </li>
        ))}
      </ul>
      <p className="mt-6">
        {orderShippingIsQuoted(order) ? "Goods total" : "Total"}{" "}
        <Price amountMinor={order.totalMinor} currencyCode={order.currencyCode} />
      </p>
      {orderShippingIsQuoted(order) ? (
        <p className="mt-2 text-sm text-taupe">
          Delivery will be quoted for {order.locality}, {order.region}.
        </p>
      ) : null}
    </div>
  );
}
