"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Package, Search, ShoppingBag, User, X } from "lucide-react";
import { useCartLive } from "@/components/cart/cart-live";
import { SavedHeartLink } from "@/components/layout/saved-heart-link";
import { MobileNav } from "@/components/layout/mobile-nav";
import { BrandLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/brands", label: "Brands" },
  { href: "/new", label: "New arrivals" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function navCurrent(pathname: string, href: string) {
  if (href === "/shop") return pathname === "/shop";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type HeaderSearchHit = {
  slug: string;
  name: string;
  brand: string;
  imageUrl: string | null;
};

const SHOP = [
  { href: "/collections", label: "All categories" },
  { href: "/shop", label: "All perfumes" },
  { href: "/new", label: "New arrivals" },
  { href: "/sale", label: "Flash sales" },
  { href: "/brands", label: "Brands" },
  { href: "/collections/womens-fragrances", label: "Women" },
  { href: "/collections/mens-fragrances", label: "Men" },
  { href: "/collections/unisex-fragrances", label: "Unisex" },
  { href: "/collections/gift-and-discovery-sets", label: "Gifts" },
];

export function Header({
  cartCount,
  signedIn,
  isAdmin = false,
  ready = true,
  showSale = false,
  showGifts = false,
  stockedSlugs,
}: {
  cartCount: number;
  signedIn: boolean;
  isAdmin?: boolean;
  ready?: boolean;
  showSale?: boolean;
  showGifts?: boolean;
  stockedSlugs?: string[];
}) {
  const shopLinks = SHOP.filter((link) => {
    if (link.href === "/sale") return showSale;
    if (link.href.startsWith("/collections/") && stockedSlugs) {
      return stockedSlugs.includes(link.href.slice("/collections/".length));
    }
    if (link.href === "/collections/gift-and-discovery-sets") return showGifts;
    return true;
  });
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [matches, setMatches] = useState<HeaderSearchHit[]>([]);
  const [searchSettled, setSearchSettled] = useState(false);
  const [panelTop, setPanelTop] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const liveCart = useCartLive();
  const count = liveCart?.cart.itemCount ?? cartCount;
  const [session, setSession] = useState({ signedIn, isAdmin, ready });
  useEffect(() => {
    let cancelled = false;
    fetch("/api/session", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { signedIn?: boolean; isAdmin?: boolean } | null) => {
        if (cancelled || !data) return;
        setSession({ signedIn: Boolean(data.signedIn), isAdmin: Boolean(data.isAdmin), ready: true });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const signedInNow = session.signedIn;
  const isAdminNow = session.isAdmin;
  const readyNow = session.ready;
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setOpen(false);
    setSearchOpen(false);
    setSearchQuery("");
    setMatches([]);
    setSearchSettled(false);
  }

  const needle = searchQuery.trim().toLowerCase();

  function onSearchChange(value: string) {
    setSearchQuery(value);
    setMatches([]);
    setSearchSettled(false);
  }

  useEffect(() => {
    if (!needle) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(needle)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : { hits: [] }))
        .then((body: { hits?: HeaderSearchHit[] }) => {
          if (controller.signal.aborted) return;
          setMatches(Array.isArray(body.hits) ? body.hits : []);
          setSearchSettled(true);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setMatches([]);
          setSearchSettled(true);
        });
    }, 150);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [needle]);

  useEffect(() => {
    if (!searchOpen) return;
    searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const measure = () => setPanelTop(headerRef.current?.getBoundingClientRect().bottom ?? 0);
    measure();
    document.body.style.overflow = "hidden";
    window.addEventListener("resize", measure);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("resize", measure);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 border-b border-espresso/10 text-espresso ${scrolled ? "bg-white/90 backdrop-blur-md" : "bg-white"}`}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[2.75rem_1fr_auto] items-center px-3 py-2 lg:grid-cols-[auto_1fr_auto] lg:gap-8 lg:px-4 lg:py-3">
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => {
              setSearchOpen(false);
              setPanelTop(headerRef.current?.getBoundingClientRect().bottom ?? 0);
              setOpen((value) => !value);
            }}
          >
            {open ? <X className="size-[18px]" strokeWidth={1.75} aria-hidden /> : <Menu className="size-[18px]" strokeWidth={1.75} aria-hidden />}
          </button>
          <BrandLogo
            className="justify-self-center lg:col-start-1 lg:justify-self-start"
            imageClassName="h-16 w-auto lg:h-20"
            size={240}
            priority
          />
          <nav className="hidden min-w-0 items-center justify-center gap-x-4 lg:flex xl:gap-x-6" aria-label="Main navigation">
            {NAV.map((item) => {
              const current = navCurrent(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-current={current ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center whitespace-nowrap text-[14px] tracking-normal ${current ? "text-gold-ink" : "text-taupe hover:text-espresso"}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center justify-end">
            {readyNow && isAdminNow ? (
              <Link href="/admin" className="hidden min-h-11 items-center px-2 text-[14px] tracking-normal text-gold-ink lg:inline-flex">
                Admin
              </Link>
            ) : null}
            <Link
              href="/track"
              prefetch
              aria-current={navCurrent(pathname, "/track") ? "page" : undefined}
              className={`hidden size-11 items-center justify-center whitespace-nowrap lg:inline-flex min-[1180px]:h-auto min-[1180px]:w-auto min-[1180px]:min-h-11 min-[1180px]:px-2 min-[1180px]:text-[14px] min-[1180px]:tracking-normal ${navCurrent(pathname, "/track") ? "text-gold-ink" : "text-taupe hover:text-espresso"}`}
            >
              <Package className="size-[18px] min-[1180px]:hidden" strokeWidth={1.75} aria-hidden />
              <span className="sr-only min-[1180px]:static min-[1180px]:m-0 min-[1180px]:h-auto min-[1180px]:w-auto min-[1180px]:overflow-visible min-[1180px]:p-0 min-[1180px]:[clip:auto] min-[1180px]:[clip-path:none]">Track order</span>
            </Link>
            <button
              type="button"
              className="grid size-11 shrink-0 place-items-center text-espresso"
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((value) => !value)}
            >
              <Search className="size-[18px]" strokeWidth={1.75} aria-hidden />
            </button>
            <span className="hidden lg:contents">
              <ThemeToggle className="text-espresso hover:text-champagne" />
            </span>
            {readyNow ? (
              <Link href={signedInNow ? "/account" : "/login"} className="hidden size-11 place-items-center hover:text-champagne lg:grid" aria-label={signedInNow ? "Account" : "Log in"}>
                <User className="size-[18px]" strokeWidth={1.75} aria-hidden />
              </Link>
            ) : (
              <span className="hidden size-11 lg:inline-block" aria-hidden />
            )}
            <SavedHeartLink className="hidden size-11 place-items-center hover:text-champagne lg:grid" />
            <Link href="/cart" className="relative grid size-11 shrink-0 place-items-center" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
              <ShoppingBag className="size-[18px]" strokeWidth={1.75} aria-hidden />
              {readyNow && count > 0 ? (
                <span className="absolute right-0 top-0 grid size-4 place-items-center rounded-full bg-leaf text-[9px] font-medium text-snow">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
        {searchOpen ? (
          <div className="border-t border-espresso/10 bg-white">
            <form
              className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3"
              onSubmit={(event) => {
                event.preventDefault();
                setSearchOpen(false);
                router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
              }}
            >
              <Search className="size-4 text-taupe" aria-hidden />
              <label className="sr-only" htmlFor="site-search">
                Search products
              </label>
              <input
                ref={searchRef}
                id="site-search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search perfumes"
                autoComplete="off"
                className="h-11 flex-1 bg-transparent text-sm text-espresso outline-none"
              />
            </form>
            {needle ? (
              <SearchMatches matches={matches} query={searchQuery} settled={searchSettled} onPick={() => setSearchOpen(false)} />
            ) : null}
          </div>
        ) : null}
      </header>
      {open ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-[60] overflow-y-auto bg-white px-6 pb-10 pt-6 text-espresso lg:hidden"
          style={{ top: panelTop }}
          aria-label="Menu"
        >
          <form
            className="flex items-center gap-3 rounded-full border border-espresso/15 px-5"
            onSubmit={(event) => {
              event.preventDefault();
              setOpen(false);
              router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
            }}
          >
            <Search className="size-4 text-taupe" aria-hidden />
            <label className="sr-only" htmlFor="site-search-mobile">
              Search products
            </label>
            <input
              id="site-search-mobile"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search perfumes"
              autoComplete="off"
              className="h-12 flex-1 bg-transparent text-sm text-espresso outline-none"
            />
          </form>
          {needle ? (
            <SearchMatches matches={matches} query={searchQuery} settled={searchSettled} onPick={() => setOpen(false)} />
          ) : null}
          <div className="mt-8">
            {NAV.map((item) => {
              const current = navCurrent(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-14 items-center border-b border-espresso/10 font-serif text-2xl ${current ? "text-gold-ink" : "text-espresso"}`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/track"
              prefetch
              aria-current={navCurrent(pathname, "/track") ? "page" : undefined}
              className={`flex min-h-14 items-center gap-3 border-b border-espresso/10 font-serif text-2xl ${navCurrent(pathname, "/track") ? "text-gold-ink" : "text-espresso"}`}
              onClick={() => setOpen(false)}
            >
              <Package className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              Track order
            </Link>
          </div>
          <p className="mt-10 text-sm text-taupe">Browse</p>
          <div className="mt-2 grid grid-cols-2 gap-x-8">
            {shopLinks.map((link) => (
              <Link
                key={link.href + link.label}
                href={link.href}
                prefetch
                className="flex min-h-11 items-center border-b border-espresso/10 py-3 text-sm"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
          {isAdminNow ? (
            <Link href="/admin" className="mt-6 flex min-h-11 items-center text-sm" onClick={() => setOpen(false)}>
              Admin
            </Link>
          ) : null}
        </nav>
      ) : null}
      {readyNow ? <MobileNav cartCount={count} signedIn={signedInNow} /> : null}
    </>
  );
}

function SearchMatches({
  matches,
  query,
  settled,
  onPick,
}: {
  matches: HeaderSearchHit[];
  query: string;
  settled: boolean;
  onPick: () => void;
}) {
  if (!settled && !matches.length) return null;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-4" aria-live="polite">
      {matches.length ? (
        <ul className="divide-y divide-espresso/10 border border-espresso/10 bg-white">
          {matches.map((hit) => (
            <li key={hit.slug}>
              <Link href={`/product/${hit.slug}`} prefetch className="flex items-center gap-3 px-3 py-2" onClick={onPick}>
                <span className="relative size-12 shrink-0 overflow-hidden bg-espresso/5">
                  {hit.imageUrl ? <Image src={hit.imageUrl} alt={hit.name} fill className="object-cover" sizes="48px" /> : null}
                </span>
                <span>
                  <span className="block text-sm font-medium">{hit.name}</span>
                  <span className="block text-xs text-taupe">{hit.brand}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-taupe">No matches for {query.trim()}.</p>
      )}
    </div>
  );
}
