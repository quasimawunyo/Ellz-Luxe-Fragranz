import Link from "next/link";
import { getStoreSettings } from "@/lib/catalog/queries";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";

export const metadata = pageMetadata({
  title: "Our authenticity promise",
  description: PAGE_DESCRIPTIONS.authenticity,
  path: "/authenticity",
});

export default async function AuthenticityPage() {
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 leading-8">
      <h1 className="font-serif text-4xl">Our authenticity promise</h1>
      <p className="mt-8">{settings.authenticityNote}</p>
      <p className="mt-6">{settings.returnsNote}</p>
      <p className="mt-6">
        <Link href="/about" className="underline underline-offset-4">
          About the shop
        </Link>
      </p>
    </div>
  );
}
