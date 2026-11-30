import Link from "next/link";
import { moderateReviewAction } from "@/app/actions/reviews";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { createServiceClient } from "@/lib/supabase/admin";

export const metadata = { title: "Reviews · Shop desk" };

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "hidden", label: "Hidden" },
] as const;

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const status = (await searchParams).status;
  const tab = TABS.some((item) => item.id === status) ? status! : "pending";
  const admin = createServiceClient();
  const { data, error } = admin
    ? await admin
        .from("reviews")
        .select("id, rating, title, body, display_name, size_label, status, reply, created_at, product_id, products(name), orders(order_number)")
        .eq("status", tab)
        .order("created_at", { ascending: false })
    : { data: null, error: { message: "Reviews are not ready yet." } };

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-4xl">Reviews</h1>
      <div className="mt-6 flex gap-2">
        {TABS.map((item) => (
          <Link
            key={item.id}
            href={item.id === "pending" ? "/admin/reviews" : `/admin/reviews?status=${item.id}`}
            className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm ${tab === item.id ? "bg-espresso text-ivory" : "border border-espresso/15 bg-white"}`}
          >
            {item.label}
          </Link>
        ))}
      </div>
      {error ? <p className="mt-6 text-sm">Reviews are not ready yet. The new table still needs to be added.</p> : null}
      <ul className="mt-6 space-y-4">
        {(data ?? []).map((review) => {
          const product = Array.isArray(review.products) ? review.products[0] : review.products;
          const order = Array.isArray(review.orders) ? review.orders[0] : review.orders;
          return (
            <li key={review.id} className="rounded-[1.25rem] border border-espresso/10 bg-white p-5">
              <p className="text-sm text-taupe">
                {product?.name ?? "Bottle"}
                {review.size_label ? ` · ${review.size_label}` : ""} · {review.rating} stars · {review.display_name}
              </p>
              <p className="mt-1 text-sm text-taupe">
                {order?.order_number ? <Link href={`/admin/orders?q=${order.order_number}`}>{order.order_number}</Link> : "Order"} ·{" "}
                {new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeZone: "Africa/Accra" }).format(new Date(review.created_at))}
              </p>
              {review.title ? <p className="mt-3 font-medium">{review.title}</p> : null}
              <p className="mt-2 whitespace-pre-wrap">{review.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {tab !== "approved" ? (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="intent" value="approved" />
                    <Button type="submit">Approve</Button>
                  </form>
                ) : null}
                {tab !== "hidden" ? (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="intent" value="hidden" />
                    <Button type="submit" variant="outline">Hide</Button>
                  </form>
                ) : null}
                <form action={moderateReviewAction}>
                  <input type="hidden" name="id" value={review.id} />
                  <input type="hidden" name="intent" value="delete" />
                  <ConfirmSubmit
                    idleLabel="Delete"
                    confirmLabel="Delete review"
                    detail="Delete this review. This cannot be undone."
                    variant="outline"
                  />
                </form>
              </div>
              <form action={moderateReviewAction} className="mt-4 space-y-2">
                <input type="hidden" name="id" value={review.id} />
                <input type="hidden" name="intent" value="reply" />
                <Textarea name="reply" defaultValue={review.reply ?? ""} placeholder="Public reply" maxLength={500} />
                <Button type="submit" variant="outline">Save reply</Button>
              </form>
            </li>
          );
        })}
      </ul>
      {!error && !(data ?? []).length ? <p className="mt-6 text-sm text-taupe">Nothing in this tab.</p> : null}
    </div>
  );
}
