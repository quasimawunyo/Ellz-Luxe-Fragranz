import Image from "next/image";
import { ReviewForm } from "@/components/reviews/review-form";
import { primaryImage } from "@/lib/catalog/helpers";
import { getProductById } from "@/lib/catalog/queries";
import { reviewDisplayName } from "@/lib/reviews/text";
import { loadReviewInvite } from "@/lib/reviews/store";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Review",
  description: "Share a review of a bottle you bought from EllzLuxe Fragranz.",
  path: "/review",
  index: false,
});

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const loaded = await loadReviewInvite(token);
  if (loaded.state === "used") {
    return <Message>This review link has already been used.</Message>;
  }
  if (loaded.state === "expired") {
    return <Message>This review link has expired.</Message>;
  }
  if (loaded.state !== "ready") {
    return <Message>This review link is not valid.</Message>;
  }
  const product = await getProductById(loaded.invite.productId);
  const image = product ? primaryImage(product) : null;

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="font-serif text-4xl">{loaded.invite.productName}</h1>
      {loaded.invite.sizeLabel ? <p className="mt-2 text-sm text-taupe">{loaded.invite.sizeLabel}</p> : null}
      {image ? (
        <div className="relative mt-6 aspect-square max-w-xs overflow-hidden bg-espresso/5">
          <Image src={image.url} alt={image.alt || loaded.invite.productName} fill sizes="320px" className="object-cover" />
        </div>
      ) : null}
      <ReviewForm token={token} defaultName={reviewDisplayName(loaded.invite.customerName)} />
    </div>
  );
}

function Message({ children }: { children: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <p className="font-serif text-3xl">{children}</p>
    </div>
  );
}
