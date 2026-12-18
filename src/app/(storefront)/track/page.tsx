import Link from "next/link";
import { TrackLookup } from "@/components/orders/track-lookup";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Track an order in Ghana",
  description: PAGE_DESCRIPTIONS.track,
  path: "/track",
});

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-serif text-4xl">Track order</h1>
      <p className="mt-4 text-sm leading-6 text-taupe">Order number and the phone number used at checkout.</p>
      <TrackLookup />
      <p className="mt-8 text-sm text-taupe">
        Have an account? <Link href="/account/orders">Order history</Link>
      </p>
    </div>
  );
}
