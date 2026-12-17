import { OPENING_HOURS_PLACEHOLDER, SHOP_MAPS_URL } from "@/lib/shop-copy";

export function PickupDetails({ hours }: { hours?: string }) {
  const shown = hours?.trim() || OPENING_HOURS_PLACEHOLDER;
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl">Pickup</h2>
      <p className="mt-3 leading-8">Ells Luxe Annex, Pantang, Accra, Ghana</p>
      <p className="mt-3 leading-8">Opening hours: {shown}</p>
      <p className="mt-3">
        <a href={SHOP_MAPS_URL} className="underline underline-offset-4" target="_blank" rel="noreferrer">
          Get directions
        </a>
      </p>
    </section>
  );
}
