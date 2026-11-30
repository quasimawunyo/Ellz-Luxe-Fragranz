"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/announcement-bar";

export function PublicAnnouncement({ message }: { message: string }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <AnnouncementBar message={message} />;
}
