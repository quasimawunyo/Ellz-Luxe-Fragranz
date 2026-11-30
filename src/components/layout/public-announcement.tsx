"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { formatGhanaPhone } from "@/lib/whatsapp";

function HomeAnnouncement({ location, phone }: { location: string; phone: string }) {
  const place = location.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  const desktop = [location ? `Free pickup at ${location}` : "", "Delivery across Ghana", phone ? `WhatsApp ${phone}` : ""]
    .filter(Boolean)
    .join("  ·  ");
  const mobile = place ? `Free pickup in ${place} · Delivery across Ghana` : "Delivery across Ghana";
  return (
    <div className="border-b border-espresso/10 bg-white text-espresso">
      <p className="px-4 py-2 text-center text-[13px] leading-5 sm:hidden">{mobile}</p>
      <p className="hidden px-4 py-2 text-center text-[13px] leading-5 sm:block">{desktop}</p>
    </div>
  );
}

export function PublicAnnouncement({
  location,
  phone,
  message,
}: {
  location: string;
  phone: string;
  message: string;
}) {
  const pathname = usePathname();
  if (pathname === "/") return <HomeAnnouncement location={location} phone={formatGhanaPhone(phone)} />;
  return <AnnouncementBar message={message} />;
}
