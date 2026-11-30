"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCartLive } from "@/components/cart/cart-live";
import { InstallPrompt } from "@/components/layout/install-prompt";

export function SiteChrome({
  children,
  header,
  extras,
  cartCount = 0,
}: {
  children: ReactNode;
  header: ReactNode;
  extras: ReactNode;
  cartCount?: number;
}) {
  const pathname = usePathname();
  const count = useCartLive()?.cart.itemCount ?? cartCount;
  if (pathname.startsWith("/admin")) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:inline-flex focus:min-h-11 focus:items-center focus:bg-ground focus:px-4 focus:text-on-dark"
      >
        Skip to content
      </a>
      {header}
      <main id="main" className="flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      {extras}
      <InstallPrompt cartCount={count} />
    </>
  );
}
