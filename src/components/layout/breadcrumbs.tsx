import { headers } from "next/headers";
import Link from "next/link";
import { env } from "@/lib/env";
import { breadcrumbJsonLd } from "@/lib/seo-schema";

export async function Breadcrumbs({
  items,
}: {
  items: { href?: string; label: string }[];
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(env.siteUrl, items)).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-taupe">
      <ol className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            {item.href ? (
              <Link href={item.href} className="relative inline-flex min-h-8 items-center after:absolute after:-inset-y-3 after:inset-x-0 after:content-['']">
                {item.label}
              </Link>
            ) : (
              <span>{item.label}</span>
            )}
            {index < items.length - 1 ? <span aria-hidden>/</span> : null}
          </li>
        ))}
      </ol>
    </nav>
    </>
  );
}
