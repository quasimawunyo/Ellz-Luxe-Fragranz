"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  ClipboardList,
  Home,
  Inbox,
  MessageSquare,
  LineChart,
  Package,
  Percent,
  Plug,
  Plus,
  Settings,
  Tags,
  Ticket,
  Truck,
  Users,
  X,
} from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: typeof Home; exact?: boolean; match?: (pathname: string) => boolean };

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Desk",
    items: [
      { href: "/admin", label: "Home", icon: Home, exact: true },
      { href: "/admin/orders", label: "Orders", icon: ClipboardList, match: (path) => path.startsWith("/admin/orders") },
      { href: "/admin/pack", label: "Pack desk", icon: Package, match: (path) => path.startsWith("/admin/pack") },
      {
        href: "/admin/products",
        label: "Edit products",
        icon: Package,
        match: (path) => path.startsWith("/admin/products") && path !== "/admin/products/new" && !path.startsWith("/admin/products/stock") && !path.startsWith("/admin/products/opening"),
      },
      { href: "/admin/products/new", label: "Add product", icon: Plus, exact: true },
      {
        href: "/admin/stock",
        label: "Stock",
        icon: Archive,
        match: (path) => path.startsWith("/admin/stock") || path.startsWith("/admin/products/stock") || path.startsWith("/admin/products/opening"),
      },
      { href: "/admin/categories", label: "Categories", icon: Tags, match: (path) => path.startsWith("/admin/categories") },
    ],
  },
  {
    label: "Selling",
    items: [
      { href: "/admin/discounts", label: "Discounts", icon: Percent, match: (path) => path.startsWith("/admin/discounts") },
      { href: "/admin/coupons", label: "Coupons", icon: Ticket, match: (path) => path.startsWith("/admin/coupons") },
      { href: "/admin/customers", label: "Customers", icon: Users, match: (path) => path.startsWith("/admin/customers") },
    ],
  },
  {
    label: "Shop",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: LineChart, match: (path) => path.startsWith("/admin/analytics") },
      { href: "/admin/delivery", label: "Delivery", icon: Truck, match: (path) => path.startsWith("/admin/delivery") },
      { href: "/admin/connections", label: "Connections", icon: Plug, match: (path) => path.startsWith("/admin/connections") },
      { href: "/admin/inbox", label: "Inbox", icon: Inbox, match: (path) => path.startsWith("/admin/inbox") },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquare, match: (path) => path.startsWith("/admin/reviews") },
      { href: "/admin/settings", label: "Settings", icon: Settings, match: (path) => path.startsWith("/admin/settings") },
    ],
  },
];

function NavLinks({
  pathname,
  onNavigate,
  inboxCount,
  reviewCount,
  showActivity,
}: {
  pathname: string;
  onNavigate?: () => void;
  inboxCount: number;
  reviewCount: number;
  showActivity: boolean;
}) {
  return (
    <nav aria-label="Shop desk" className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory/50">{group.label}</p>
          <ul className="mt-2 space-y-1">
            {group.items.map((item) => {
              const active = item.match ? item.match(pathname) : item.exact ? pathname === item.href : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px]",
                      active ? "bg-ivory font-medium text-espresso" : "text-ivory/90 hover:bg-white/10",
                    )}
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
                    {item.label}
                    {item.href === "/admin/inbox" && inboxCount > 0 ? <span className="ml-auto text-xs">{inboxCount}</span> : null}
                    {item.href === "/admin/reviews" && reviewCount > 0 ? <span className="ml-auto text-xs">{reviewCount}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          {group.label === "Shop" && showActivity ? (
            <ul className="mt-1">
              <li>
                <Link
                  href="/admin/activity"
                  aria-current={pathname.startsWith("/admin/activity") ? "page" : undefined}
                  onClick={onNavigate}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px]",
                    pathname.startsWith("/admin/activity") ? "bg-ivory font-medium text-espresso" : "text-ivory/90 hover:bg-white/10",
                  )}
                >
                  Activity
                </Link>
              </li>
            </ul>
          ) : null}
        </div>
      ))}
    </nav>
  );
}

function DeskMark() {
  return (
    <div className="px-5 py-5">
      <BrandLogo href={false} label="EllzLuxe Fragranz" size={240} className="w-36" />
      <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-ivory/55">Shop desk</p>
    </div>
  );
}

function Person({ name, email }: { name: string; email: string | null }) {
  return (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <BrandLogo href={false} label="EllzLuxe Fragranz" size={80} className="w-10" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{name}</span>
          {email ? <span className="block truncate text-xs text-ivory/60">{email}</span> : null}
        </span>
      </div>
      <div className="mt-4 flex flex-col items-start gap-2 text-sm">
        <Link href="/shop" className="text-ivory/80 hover:text-ivory">
          View store
        </Link>
        <form action={signOutAction}>
          <button type="submit" className="text-ivory/80 hover:text-ivory">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminShell({
  name,
  email,
  inboxCount = 0,
  reviewCount = 0,
  showActivity = false,
  children,
}: {
  name: string;
  email: string | null;
  inboxCount?: number;
  reviewCount?: number;
  showActivity?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setOpen(false);
  }

  return (
    <div className="min-h-full bg-ivory">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col bg-espresso text-ivory print:hidden lg:flex">
          <DeskMark />
          <NavLinks pathname={pathname} inboxCount={inboxCount} reviewCount={reviewCount} showActivity={showActivity} />
          <Person name={name} email={email} />
        </aside>

        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between bg-espresso px-4 py-3 text-ivory print:hidden lg:hidden">
            <button type="button" className="min-h-11 px-1 text-sm" onClick={() => setOpen(true)}>
              Menu
            </button>
            <Link href="/shop" className="min-h-11 px-1 text-sm">
              Store
            </Link>
          </header>
          <div className="px-4 py-6 lg:px-8 lg:py-8">{children}</div>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <button type="button" className="absolute inset-0 bg-espresso/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-[min(100%,20rem)] flex-col bg-espresso text-ivory">
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-sm">Menu</p>
              <button type="button" className="grid size-11 place-items-center" aria-label="Close" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <DeskMark />
            <NavLinks pathname={pathname} inboxCount={inboxCount} reviewCount={reviewCount} showActivity={showActivity} onNavigate={() => setOpen(false)} />
            <Person name={name} email={email} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
