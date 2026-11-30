"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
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
  text: string;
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
  { href: "/track", label: "Track order" },
];

export function Header({
  cartCount,
  signedIn,
  isAdmin = false,
  ready = true,
  showSale = false,
  showGifts = false,
  searchHits = [],
}: {
  cartCount: number;
  signedIn: boolean;
  isAdmin?: boolean;
  ready?: boolean;
  showSale?: boolean;
  showGifts?: boolean;
  searchHits?: HeaderSearchHit[];
}) {
  const shopLinks = SHOP.filter((link) => {
    if (link.href === "/sale") return showSale;
    if (link.href === "/collections/gift-and-discovery-sets") return showGifts;
    return true;
  });
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [panelTop, setPanelTop] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const home = pathname === "/";
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setOpen(false);
    setSearchOpen(false);
    setSearchQuery("");
  }

  const needle = searchQuery.trim().toLowerCase();
  const matches = needle ? searchHits.filter((hit) => hit.text.includes(needle)).slice(0, 8) : [];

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
        className={`sticky top-0 z-40 border-b ${home ? `border-gold text-on-dark ${scrolled ? "bg-ground/90 backdrop-blur-md" : "bg-ground"}` : `border-espresso/10 text-espresso ${scrolled ? "bg-white/90 backdrop-blur-md" : "bg-white"}`}`}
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
            imageClassName="h-12 w-auto lg:h-16"
            size={176}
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
                  className={`inline-flex min-h-11 items-center whitespace-nowrap text-[12px] uppercase tracking-[0.14em] xl:text-[13.5px] xl:tracking-[0.16em] ${home ? (current ? "text-gold" : "text-muted-dark hover:text-on-dark") : current ? "text-gold-ink" : "text-taupe hover:text-espresso"}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center justify-end">
            <button
              type="button"
              className={`grid size-11 shrink-0 place-items-center ${home ? "text-on-dark" : "text-espresso"}`}
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((value) => !value)}
            >
              <Search className="size-[18px]" strokeWidth={1.75} aria-hidden />
            </button>
            <span className="hidden lg:contents">
              <ThemeToggle className={home ? "text-on-dark hover:text-gold" : "text-espresso hover:text-champagne"} />
            </span>
            {ready ? (
              <>
                {isAdmin ? (
                  <Link href="/admin" className={`hidden min-h-11 items-center px-2 text-[13.5px] uppercase tracking-[0.16em] lg:inline-flex ${home ? "text-gold" : "text-gold-ink"}`}>
                    Admin
                  </Link>
                ) : null}
                <Link href={signedIn ? "/account" : "/login"} className={`hidden size-11 place-items-center lg:grid ${home ? "hover:text-gold" : "hover:text-champagne"}`} aria-label={signedIn ? "Account" : "Log in"}>
                  <User className="size-[18px]" strokeWidth={1.75} aria-hidden />
                </Link>
              </>
            ) : (
              <span className="hidden size-11 lg:inline-block" aria-hidden />
            )}
            <SavedHeartLink className={`hidden size-11 place-items-center lg:grid ${home ? "hover:text-gold" : "hover:text-champagne"}`} />
            <Link href="/cart" className="relative grid size-11 shrink-0 place-items-center" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}>
              <ShoppingBag className="size-[18px]" strokeWidth={1.75} aria-hidden />
              {ready && cartCount > 0 ? (
                <span className="absolute right-0 top-0 grid size-4 place-items-center rounded-full bg-leaf text-[9px] font-medium text-snow">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
        {searchOpen ? (
          <div className={home ? "border-t border-gold/30 bg-ground" : "border-t border-espresso/10 bg-white"}>
            <form
              className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3"
              onSubmit={(event) => {
                event.preventDefault();
                setSearchOpen(false);
                router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
              }}
            >
              <Search className={`size-4 ${home ? "text-muted-dark" : "text-taupe"}`} aria-hidden />
              <label className="sr-only" htmlFor="site-search">
                Search products
              </label>
              <input
                ref={searchRef}
                id="site-search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search perfumes"
                autoComplete="off"
                className={`h-11 flex-1 bg-transparent text-sm outline-none ${home ? "text-on-dark placeholder:text-muted-dark" : "text-espresso"}`}
              />
            </form>
            {needle ? <SearchMatches matches={matches} query={searchQuery} onDark={home} onPick={() => setSearchOpen(false)} /> : null}
          </div>
        ) : null}
      </header>
      {open ? (
        <nav
          className={`fixed inset-x-0 bottom-0 z-[60] overflow-y-auto px-6 pb-10 pt-6 lg:hidden ${home ? "bg-ground-deep text-on-dark" : "bg-white text-espresso"}`}
          style={{ top: panelTop }}
          aria-label="Menu"
        >
          <form
            className={`flex items-center gap-3 rounded-full border px-5 ${home ? "border-gold/30" : "border-espresso/15"}`}
            onSubmit={(event) => {
              event.preventDefault();
              setOpen(false);
              router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
            }}
          >
            <Search className={`size-4 ${home ? "text-muted-dark" : "text-taupe"}`} aria-hidden />
            <label className="sr-only" htmlFor="site-search-mobile">
              Search products
            </label>
            <input
              id="site-search-mobile"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search perfumes"
              autoComplete="off"
              className={`h-12 flex-1 bg-transparent text-sm outline-none ${home ? "text-on-dark placeholder:text-muted-dark" : "text-espresso"}`}
            />
          </form>
          {needle ? <SearchMatches matches={matches} query={searchQuery} onDark={home} onPick={() => setOpen(false)} /> : null}
          <div className="mt-8">
            {NAV.map((item) => {
              const current = navCurrent(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-14 items-center border-b font-serif text-2xl ${home ? `border-gold/20 ${current ? "text-gold" : "text-on-dark"}` : `border-espresso/10 ${current ? "text-gold-ink" : "text-espresso"}`}`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <p className={`mt-10 text-sm ${home ? "text-muted-dark" : "text-taupe"}`}>Browse</p>
          <div className="mt-2 grid grid-cols-2 gap-x-8">
            {shopLinks.map((link) => (
              <Link
                key={link.href + link.label}
                href={link.href}
                prefetch
                className={`flex min-h-11 items-center border-b py-3 text-sm ${home ? "border-gold/20" : "border-espresso/10"}`}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
          {isAdmin ? (
            <Link href="/admin" className="mt-6 flex min-h-11 items-center text-sm" onClick={() => setOpen(false)}>
              Admin
            </Link>
          ) : null}
        </nav>
      ) : null}
      {ready ? <MobileNav cartCount={cartCount} signedIn={signedIn} /> : null}
    </>
  );
}

function SearchMatches({
  matches,
  query,
  onDark = false,
  onPick,
}: {
  matches: HeaderSearchHit[];
  query: string;
  onDark?: boolean;
  onPick: () => void;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-4" aria-live="polite">
      {matches.length ? (
        <ul className={onDark ? "divide-y divide-gold/20 border border-gold/30 bg-ground-deep" : "divide-y divide-espresso/10 border border-espresso/10 bg-white"}>
          {matches.map((hit) => (
            <li key={hit.slug}>
              <Link href={`/product/${hit.slug}`} prefetch className="flex items-center gap-3 px-3 py-2" onClick={onPick}>
                <span className={`relative size-12 shrink-0 overflow-hidden ${onDark ? "bg-ground" : "bg-espresso/5"}`}>
                  {hit.imageUrl ? <Image src={hit.imageUrl} alt="" fill className="object-cover" sizes="48px" /> : null}
                </span>
                <span>
                  <span className="block text-sm font-medium">{hit.name}</span>
                  <span className={`block text-xs ${onDark ? "text-muted-dark" : "text-taupe"}`}>{hit.brand}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`text-sm ${onDark ? "text-muted-dark" : "text-taupe"}`}>No matches for {query.trim()}.</p>
      )}
    </div>
  );
}
