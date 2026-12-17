"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { DELIVERY_WINDOW } from "@/lib/shop-copy";
import { formatGhanaPhone } from "@/lib/whatsapp";

function HomeAnnouncement({ location, phone }: { location: string; phone: string }) {
  const place = location.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  const desktop = [location ? `Free pickup at ${location}` : "", DELIVERY_WINDOW, phone ? `WhatsApp ${phone}` : ""]
    .filter(Boolean)
    .join("  ·  ");
  const mobile = place ? `Free pickup in ${place} · ${DELIVERY_WINDOW}` : DELIVERY_WINDOW;
  return (
    <div className="border-b border-on-dark/15 bg-ground text-on-dark">
      <p className="px-4 py-2 text-center text-xs leading-5 sm:hidden">{mobile}</p>
      <p className="hidden px-4 py-2 text-center text-[13px] leading-5 sm:block">{desktop}</p>
    </div>
  );
}

const UNUSED_ANNOUNCEMENT = "EllzLuxe Fragranz · WhatsApp 0593634512";

function customAnnouncement(value: string) {
  const text = value.trim();
  if (!text || text === UNUSED_ANNOUNCEMENT) return "";
  return text;
}

export function PublicAnnouncement({
  location,
  phone,
  message,
  announcement = "",
}: {
  location: string;
  phone: string;
  message: string;
  announcement?: string;
}) {
  const pathname = usePathname();
  const custom = customAnnouncement(announcement);
  if (pathname === "/") {
    if (!custom) return <HomeAnnouncement location={location} phone={formatGhanaPhone(phone)} />;
    return (
      <div className="border-b border-on-dark/15 bg-ground text-on-dark">
        <p className="px-4 py-2 text-center text-xs leading-5 sm:text-[13px]">{custom}</p>
      </div>
    );
  }
  return <AnnouncementBar message={custom || message} />;
}
