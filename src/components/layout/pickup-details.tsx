import { customerHours, shopMapsUrl } from "@/lib/shop-copy";

export function PickupDetails({ hours }: { hours?: string }) {
  const shown = customerHours(hours);
  const directions = shopMapsUrl();
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl">Pickup</h2>
      <p className="mt-3 leading-8">Ells Luxe Annex, Pantang, Accra, Ghana</p>
      {shown ? <p className="mt-3 leading-8">Opening hours: {shown}</p> : null}
      {directions ? (
        <p className="mt-3">
          <a href={directions} className="underline underline-offset-4" target="_blank" rel="noreferrer">
            Get directions
          </a>
        </p>
      ) : null}
    </section>
  );
}
