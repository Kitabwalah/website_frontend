"use client";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useHydrated } from "@/lib/useHydrated";
import { useCartFx } from "@/components/motion/cartFx";
import { Bump } from "@/components/motion/Bump";
import { ease, spring } from "@/components/motion/tokens";

/**
 * Scroll behaviour for the header (brief v3 §10.1 / §11.2 header-condense):
 * the hairline fades in after 4px; the desktop strip hides on scroll down past
 * 120px and returns on scroll up; on phones the top row fades over 48px while
 * it scrolls away (the header is sticky at -56px so the search stays pinned).
 */
export function HeaderShell({ children, strip }: { children: ReactNode; strip: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      el.dataset.scrolled = String(y > 4);
      if (y < 120) el.dataset.strip = "shown";
      else if (Math.abs(y - last) > 6) el.dataset.strip = y > last ? "hidden" : "shown";
      el.style.setProperty("--row1", String(Math.max(0, 1 - y / 48)));
      last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <header ref={ref} data-scrolled="false" data-strip="shown" className="kw-header sticky top-[-56px] z-50 text-ink md:top-0">
        <div className="material-bar relative z-10 [&>div:first-child]:opacity-[var(--row1,1)] md:[&>div:first-child]:opacity-100">{children}</div>
        <div className="kw-strip material-bar absolute inset-x-0 top-full z-0 hidden border-t border-ink/[0.05] md:block">{strip}</div>
      </header>
      {/* Room for the strip, which floats under the bar so it can slide away. */}
      <div className="hidden h-11 md:block" aria-hidden />
    </>
  );
}

export function LocationButton() {
  const label = useLocation((s) => s.label);
  const open = useLocation((s) => s.openPicker);
  const hydrated = useHydrated();
  return (
    <button
      onClick={open}
      // slop-ok[rounded]: brief v3 §10.1 location capsule
      className="press flex h-10 min-w-0 max-w-[180px] items-center gap-1.5 rounded-full bg-surface-3 pl-2.5 pr-3 text-left transition-colors hover:bg-fill lg:max-w-[240px]"
      aria-label="Choose delivery location"
    >
      <Icon name="pin" size={20} className="shrink-0 text-ink" />
      <span className="min-w-0 leading-[1.15]">
        <span className="block text-[11px] font-medium text-ink-3 sm:text-[12px]">Delivering to</span>
        <span className="flex items-center gap-0.5 text-[13px] font-semibold sm:text-[14px]">
          <span className="truncate">{hydrated && label ? label : "Select location"}</span>
          <Icon name="chevronDown" size={12} strokeWidth={2.2} className="shrink-0" />
        </span>
      </span>
    </button>
  );
}

const MENU: [string, string, IconName][] = [
  ["/account", "My account", "user"],
  ["/account/orders", "Orders", "box"],
  ["/account/wishlist", "Wishlist", "heart"],
  ["/account/wallet", "Wallet", "wallet"],
  ["/account/coupons", "Coupons", "tag"],
  ["/account/addresses", "Addresses", "pin"],
  ["/support", "Help and support", "chat"],
];

export function HeaderActions() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const logout = useAuth((s) => s.logout);
  const count = useCart((s) => s.count);
  const bump = useCartFx((s) => s.bump);
  const hydrated = useHydrated();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const signedIn = hydrated && !!token;
  const first = (user?.displayName as string | undefined) ?? (user?.name as string | undefined) ?? null;
  const n = hydrated ? count : 0;

  return (
    <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
      <div className="relative" ref={ref}>
        {signedIn ? (
          // slop-ok[rounded]: brief v3 §6.1 capsule icon button
          <button onClick={() => setMenu((v) => !v)} className="press flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold hover:bg-surface-3" aria-expanded={menu} aria-haspopup="menu" aria-label="Account menu">
            <span className="grid h-8 w-8 place-items-center circle bg-brand-tint text-ink">
              <Icon name="user" size={18} />
            </span>
            <span className="hidden max-w-[110px] truncate lg:inline">{first ? first.split(" ")[0] : "Account"}</span>
            <Icon name="chevronDown" size={12} strokeWidth={2.2} className="hidden lg:block" />
          </button>
        ) : (
          // slop-ok[rounded]: brief v3 §6.1 capsule text button
          <button onClick={() => openLogin()} aria-label="Log in or sign up" className="press flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-semibold hover:bg-surface-3">
            <Icon name="user" />
            <span className="hidden lg:inline">Log in</span>
          </button>
        )}
        <AnimatePresence>
          {menu && signedIn ? (
            <m.div
              role="menu"
              initial={{ opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: spring.snappy }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: ease.in } }}
              style={{ transformOrigin: "top right" }}
              // slop-ok[rounded,shadow]: brief v3 §6.1 r-lg popover, §6.2 e2 floating layer
              className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-lg bg-surface p-1.5 text-[15px] text-ink shadow-[var(--shadow-e2)]"
            >
              {first ? <p className="truncate px-3 pb-2 pt-1.5 text-[13px] text-ink-3">Signed in as <span className="font-semibold text-ink">{first}</span></p> : null}
              {MENU.map(([href, label, icon]) => (
                // slop-ok[rounded]: brief v3 §6.1 r-sm menu row
                <Link key={href} href={href} role="menuitem" onClick={() => setMenu(false)} className="flex h-11 items-center gap-3 rounded-sm px-3 hover:bg-surface-3">
                  <Icon name={icon} size={18} className="text-ink-3" />
                  {label}
                </Link>
              ))}
              <div className="mx-3 my-1 h-px bg-line-soft" />
              <button
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  void logout();
                }}
                // slop-ok[rounded]: brief v3 §6.1 r-sm menu row
                className="flex h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-bad hover:bg-bad-ground"
              >
                <Icon name="logout" size={18} />
                Log out
              </button>
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>
      {/* slop-ok[rounded]: brief v3 §6.1 round icon button */}
      <Link href="/account/wishlist" className="press hidden h-10 w-10 place-items-center rounded-full hover:bg-surface-3 sm:grid" aria-label="Wishlist">
        <Icon name="heart" />
      </Link>
      <Link
        href="/cart"
        data-cart-target
        // slop-ok[rounded]: brief v3 §10.1 cart capsule
        className="press relative hidden h-10 items-center gap-2 rounded-full bg-brand pl-3.5 pr-4 text-[15px] font-semibold text-brand-ink transition-colors hover:bg-brand-hover md:flex"
        aria-label={`Cart, ${n} items`}
      >
        <Bump trigger={bump} scale={1.12} className="grid">
          <Icon name="bag" size={20} />
        </Bump>
        <span>Cart</span>
        {n > 0 ? (
          <Bump trigger={bump} className="grid h-[18px] min-w-[18px] place-items-center circle bg-ink px-1 text-[11px] font-semibold tabular-nums text-surface">
            {n}
          </Bump>
        ) : null}
      </Link>
      {/* Phones: a compact cart button; the View-cart pill carries the flight target. */}
      <Link href="/cart" className="press relative grid h-10 w-10 place-items-center circle bg-brand text-brand-ink md:hidden" aria-label={`Cart, ${n} items`}>
        <Bump trigger={bump} scale={1.12} className="grid">
          <Icon name="bag" size={20} />
        </Bump>
        {n > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center circle bg-ink px-1 text-[11px] font-semibold tabular-nums text-surface">{n}</span>
        ) : null}
      </Link>
    </div>
  );
}
