import { DELIVERY_ZONE_FEES, deliveryFeesReady, deliveryFromLabel, zoneFeeLabel } from "@/lib/delivery/zones";

export function DeliveryFeeTable() {
  if (!deliveryFeesReady()) return null;
  return (
    <div className="text-sm leading-6">
      <p>Delivery estimate: {deliveryFromLabel()}.</p>
      <ul className="mt-2 space-y-1">
        {DELIVERY_ZONE_FEES.map((zone) => (
          <li key={zone.zone}>
            {zone.zone}: {zoneFeeLabel(zone.feeCedis)}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-taupe">This payment does not include the delivery fee yet.</p>
    </div>
  );
}
