import { customerHours, SHOP_MAPS_URL } from "@/lib/shop-copy";

function mapsUrl() {
  const url = SHOP_MAPS_URL.trim();
  if (!url.startsWith("https://") || url.includes("PLACEHOLDER")) return "";
  return url;
}

export function PickupDetails({ hours }: { hours?: string }) {
  const shown = customerHours(hours) || "Contact us for details.";
  const directions = mapsUrl();
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl">Pickup</h2>
      <p className="mt-3 leading-8">Ells Luxe Annex, Pantang, Accra, Ghana</p>
      <p className="mt-3 leading-8">Opening hours: {shown}</p>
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
