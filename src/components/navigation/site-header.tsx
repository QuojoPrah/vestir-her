"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { mainNav, siteConfig, type NavLink } from "@/config/site";
import { cn } from "@/lib/utils";

const iconBtn =
  "relative inline-flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:text-burgundy";

/** `cartCount` is a server-rendered badge, passed in because it reads cookies. */
export function SiteHeader({ cartCount }: { cartCount?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close overlays when the route changes (adjusting state during render).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setSearchOpen(false);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-500",
        scrolled ? "border-line bg-ivory/95 shadow-[0_8px_30px_-20px_rgb(75_16_34/0.4)] backdrop-blur" : "border-transparent bg-ivory",
      )}
    >
      <div
        className={cn(
          "mx-auto grid max-w-[88rem] grid-cols-[1fr_auto_1fr] items-center px-2 transition-[height] duration-500 sm:px-4 lg:px-10",
          scrolled ? "h-16" : "h-20 lg:h-24",
        )}
      >
        {/* Left: mobile menu / desktop nav */}
        <div className="flex items-center">
          <button type="button" className={cn(iconBtn, "lg:hidden")} aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu className="h-[22px] w-[22px]" strokeWidth={1.4} />
          </button>
          <button type="button" className={cn(iconBtn, "lg:hidden")} aria-label="Search" onClick={() => setSearchOpen(true)}>
            <Search className="h-5 w-5" strokeWidth={1.4} />
          </button>
          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-7 xl:gap-9">
              {mainNav.filter((l) => l.label !== "Home").slice(0, 4).map((link) => (
                <DesktopNavItem key={link.label} link={link} active={!link.children && pathname === link.href} />
              ))}
            </ul>
          </nav>
        </div>

        <Logo />

        {/* Right: secondary nav + icons */}
        <div className="flex items-center justify-end">
          <nav aria-label="Secondary" className="mr-5 hidden xl:block">
            <ul className="flex items-center gap-8">
              {mainNav.filter((l) => ["About Us", "Contact"].includes(l.label)).map((link) => (
                <DesktopNavItem key={link.label} link={link} active={pathname === link.href} />
              ))}
            </ul>
          </nav>
          <button type="button" className={cn(iconBtn, "hidden lg:inline-flex")} aria-label="Search" onClick={() => setSearchOpen(true)}>
            <Search className="h-5 w-5" strokeWidth={1.4} />
          </button>
          <Link href="/account" className={cn(iconBtn, "hidden sm:inline-flex")} aria-label="Your account">
            <User className="h-5 w-5" strokeWidth={1.4} />
          </Link>
          <Link href="/wishlist" className={iconBtn} aria-label="Wishlist">
            <Heart className="h-5 w-5" strokeWidth={1.4} />
          </Link>
          <Link href="/cart" className={iconBtn} aria-label="Shopping bag">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.4} />
            {cartCount}
          </Link>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function DesktopNavItem({ link, active }: { link: NavLink; active: boolean }) {
  const [open, setOpen] = useState(false);
  const label = (
    <span className={cn("link-underline pb-1 text-[0.72rem] font-medium uppercase tracking-[0.16em]", active ? "text-burgundy" : "text-charcoal")}>
      {link.label}
    </span>
  );

  if (!link.children) {
    return (
      <li>
        <Link href={link.href} className="hover:text-burgundy" aria-current={active ? "page" : undefined}>
          {label}
        </Link>
      </li>
    );
  }

  return (
    <li className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="inline-flex items-center gap-1 hover:text-burgundy"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        {label}
        <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} strokeWidth={1.5} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="absolute left-1/2 top-full z-50 w-[30rem] -translate-x-1/2 pt-5"
          >
            <div className="grid grid-cols-2 gap-x-8 border border-line bg-ivory p-7 shadow-[var(--shadow-soft)]">
              <p className="eyebrow col-span-2 mb-4 text-gold">Shop by style</p>
              {link.children.map((child) => (
                <Link key={child.href} href={child.href} className="py-2 font-display text-lg text-charcoal transition-colors hover:text-burgundy">
                  {child.label}
                </Link>
              ))}
              <Link href={link.href} className="eyebrow col-span-2 mt-5 border-t border-line pt-5 text-burgundy">
                View all dresses →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function useLockScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose]);
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useLockScroll(open);
  useEscape(open, onClose);
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.div className="absolute inset-0 bg-charcoal/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            className="absolute inset-y-0 left-0 flex w-[min(88vw,24rem)] flex-col bg-ivory"
            initial={reduce ? { opacity: 0 } : { x: "-100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "-100%" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <span className="eyebrow text-gold">Menu</span>
              <button ref={closeRef} type="button" className={iconBtn} aria-label="Close menu" onClick={onClose}>
                <X className="h-5 w-5" strokeWidth={1.4} />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 py-4">
              <ul>
                {mainNav.map((link) => (
                  <li key={link.label} className="border-b border-line/70">
                    {link.children ? (
                      <>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between py-4 font-display text-[1.6rem] text-charcoal"
                          aria-expanded={expanded === link.label}
                          onClick={() => setExpanded((e) => (e === link.label ? null : link.label))}
                        >
                          {link.label}
                          <ChevronDown className={cn("h-4 w-4 transition-transform", expanded === link.label && "rotate-180")} strokeWidth={1.4} />
                        </button>
                        <AnimatePresence initial={false}>
                          {expanded === link.label && (
                            <motion.ul initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                              {link.children.map((c) => (
                                <li key={c.href}>
                                  <Link href={c.href} className="block py-2.5 pl-3 text-[0.95rem] text-muted hover:text-burgundy">
                                    {c.label}
                                  </Link>
                                </li>
                              ))}
                              <li>
                                <Link href={link.href} className="eyebrow block py-3 pl-3 text-burgundy">
                                  View all dresses
                                </Link>
                              </li>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </>
                    ) : (
                      <Link href={link.href} className="block py-4 font-display text-[1.6rem] text-charcoal hover:text-burgundy">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <div className="space-y-3 border-t border-line bg-beige/50 px-6 py-6 text-sm">
              <Link href="/account" className="flex items-center gap-3 text-charcoal">
                <User className="h-4 w-4" strokeWidth={1.4} /> Sign in / Create account
              </Link>
              <Link href="/orders/track" className="flex items-center gap-3 text-charcoal">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.4} /> Track an order
              </Link>
              <a href={siteConfig.instagram.url} target="_blank" rel="noreferrer" className="block pt-2 text-muted">
                {siteConfig.instagram.handle} on Instagram
              </a>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  useLockScroll(open);
  useEscape(open, onClose);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search">
          <motion.div className="absolute inset-0 bg-charcoal/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="relative bg-ivory px-4 pb-10 pt-6 shadow-[var(--shadow-soft)] sm:px-10"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto max-w-3xl">
              <div className="mb-6 flex items-center justify-between">
                <span className="eyebrow text-gold">Search Vestir Her</span>
                <button type="button" className={iconBtn} aria-label="Close search" onClick={onClose}>
                  <X className="h-5 w-5" strokeWidth={1.4} />
                </button>
              </div>
              <form action="/shop" method="get" role="search" className="flex items-center border-b border-charcoal/60 focus-within:border-burgundy">
                <Search className="h-5 w-5 text-muted" strokeWidth={1.4} aria-hidden />
                <label htmlFor="site-search" className="sr-only">
                  Search for dresses
                </label>
                <input
                  ref={inputRef}
                  id="site-search"
                  name="q"
                  type="search"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Search dresses, colours, occasions…"
                  className="w-full bg-transparent px-4 py-4 font-display text-2xl text-charcoal placeholder:text-muted/60 focus:outline-none sm:text-3xl"
                />
              </form>
              <div className="mt-6 flex flex-wrap gap-2">
                {["Dinner dresses", "Church", "Bodycon", "Maxi", "Office"].map((term) => (
                  <Link key={term} href={`/shop?q=${encodeURIComponent(term)}`} className="border border-line px-4 py-2 text-xs text-charcoal hover:border-burgundy hover:text-burgundy">
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
