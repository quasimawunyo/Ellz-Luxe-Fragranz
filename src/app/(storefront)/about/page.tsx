import Image from "next/image";
import Link from "next/link";
import { StoreContact } from "@/components/layout/store-details";
import { buttonVariants } from "@/components/ui/button";
import { getStoreSettings } from "@/lib/catalog/queries";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";
import { PAGE_DESCRIPTIONS } from "@/lib/seo-copy";
import { customerHours } from "@/lib/shop-copy";
import { whatsappHref } from "@/lib/whatsapp";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "About the shop in Accra",
  description: PAGE_DESCRIPTIONS.about,
  path: "/about",
});

export default async function AboutPage() {
  const settings = await getStoreSettings();
  const wa = whatsappHref(settings.contactPhone, "Hello, I have a question about EllzLuxe Fragranz.");

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 leading-8">
      <h1 className="font-serif text-4xl md:text-5xl">About</h1>
      <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-espresso/5">
        <Image
          src="/images/story.jpg"
          alt="Perfume bottles on display at EllzLuxe Fragranz"
          fill
          sizes="(min-width: 768px) 48rem, 100vw"
          className="object-cover"
        />
      </div>
      <div className="mt-10">
        {settings.aboutStory ? <p>{settings.aboutStory}</p> : null}
        {customerHours(settings.openingHours) ? (
          <section className="mt-8">
            <h2 className="font-serif text-2xl">Opening hours</h2>
            <p className="mt-3 whitespace-pre-line">{customerHours(settings.openingHours)}</p>
          </section>
        ) : null}
        {settings.location ? (
          <section className="mt-8">
            <h2 className="font-serif text-2xl">Find the shop</h2>
            <p className="mt-3">{settings.location}</p>
            <p className="mt-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.location)}`}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                Directions on Google Maps
              </a>
            </p>
          </section>
        ) : null}
        <p className="mt-6">{settings.deliveryPromise}</p>
        <p className="mt-6">{settings.shippingNote}</p>
        <p className="mt-6">
          <Link href="/authenticity" className="underline underline-offset-4">
            Our authenticity promise
          </Link>
        </p>
        <StoreContact settings={settings} className="mt-8 space-y-2 text-sm text-taupe" />
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/shop" className={cn(buttonVariants({ variant: "shop" }), "px-8")}>
            Shop
          </Link>
          {wa ? (
            <a href={wa} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "whatsapp" }))}>
              WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
