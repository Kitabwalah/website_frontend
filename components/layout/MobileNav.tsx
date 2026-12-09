"use client";
/**
 * Phone tab bar (brief v3 §10.18): a floating material capsule with Home,
 * Categories, Print and Used books; a brand-tint capsule slides behind the
 * active tab. Above it, the View-cart pill (app ViewCartBar) appears while the
 * cart has items. Both hide from md up and on routes with their own sticky
 * bottom bar. The height of whatever is shown is published as
 * --kw-bottom-ui on <html> so other floating buttons can sit above it.
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import { useEffect } from "react";
import { cn, productImage, rupees, toNumber } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useCart } from "@/lib/cart";
import { useHydrated } from "@/lib/useHydrated";
import { useCartFx } from "@/components/motion/cartFx";
import { Bump } from "@/components/motion/Bump";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { spring } from "@/components/motion/tokens";

const ITEMS: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Home", icon: "home", match: (p) => p === "/" },
  { href: "/shop", label: "Categories", icon: "grid", match: (p) => p.startsWith("/shop") || p.startsWith("/product-category") },
  { href: "/print", label: "Print", icon: "printer", match: (p) => p.startsWith("/print") },
  { href: "/used-books", label: "Used books", icon: "book", match: (p) => p.startsWith("/used-books") },
];

/** Routes with their own sticky bottom bar (cart, checkout, product, order). */
const HIDDEN = [/^\/checkout/, /^\/order\//, /^\/cart/, /^\/product\//];

/** Tab bar height plus its 8px float; the pill adds 64. */
export const MOBILE_NAV_HEIGHT = 70;
const PILL_SPACE = 64;

export function MobileNav() {
  const pathname = usePathname() ?? "/";
  const hidden = HIDDEN.some((r) => r.test(pathname));
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const count = useCart((s) => s.count);
  const server = useCart((s) => s.server);
  const bump = useCartFx((s) => s.bump);
  const pill = hydrated && !hidden && count > 0;

  useEffect(() => {
    const px = hidden ? 0 : MOBILE_NAV_HEIGHT + (pill ? PILL_SPACE : 0);
    document.documentElement.style.setProperty("--kw-bottom-ui", `${px}px`);
  }, [hidden, pill]);

  if (hidden) return null;
  const covers = lines.slice(0, 3).map((l) => (l.product ? productImage(l.product, "thumbnail") : null));
  const total = server ? toNumber(server.subtotal) : null;

  return (
    <>
      <div className={cn("md:hidden", pill ? "h-[calc(150px+env(safe-area-inset-bottom))]" : "h-[calc(86px+env(safe-area-inset-bottom))]")} aria-hidden />
      <div className="pointer-events-none fixed inset-x-3 bottom-[calc(8px+env(safe-area-inset-bottom))] z-40 flex flex-col gap-2 md:hidden">
        <AnimatePresence>
          {pill ? (
            <m.div key="pill" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: spring.sheet }} exit={{ y: 80, opacity: 0, transition: { duration: 0.25 } }} className="pointer-events-auto">
              <Link
                href="/cart"
                data-cart-target="pill"
                // slop-ok[rounded,shadow]: brief v3 §10.18 View-cart pill is a capsule with e2
                className="press flex h-14 items-center gap-3 rounded-full border border-brand-press bg-brand pl-2.5 pr-2 text-brand-ink shadow-[var(--shadow-e2)]"
              >
                <span className="flex shrink-0 -space-x-3">
                  {covers.map((src, i) => (
                    <span key={i} className="relative h-9 w-9 overflow-hidden circle border-2 border-brand bg-surface">
                      {src ? <Image src={src} alt="" fill sizes="36px" className="object-contain p-0.5" /> : null}
                    </span>
                  ))}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[17px] font-bold">View cart</span>
                  <span className="flex items-center gap-1 text-[13px] font-medium text-brand-ink/80">
                    <Bump trigger={bump} scale={1.2} className="inline-flex">
                      <NumberRoll value={count} />
                    </Bump>
                    {count === 1 ? "item" : "items"}
                    {total != null ? <>, <NumberRoll value={total} format={rupees} /></> : null}
                  </span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center circle bg-ink text-surface">
                  <Icon name="chevronRight" size={18} strokeWidth={2.2} />
                </span>
              </Link>
            </m.div>
          ) : null}
        </AnimatePresence>
        <nav
          aria-label="Main"
          // slop-ok[rounded,shadow]: brief v3 §10.18 floating capsule tab bar, material, e2
          className="material-bar pointer-events-auto rounded-full shadow-[var(--shadow-e2)]"
        >
          <ul className="grid h-[62px] grid-cols-4 p-1.5">
            {ITEMS.map((i) => {
              const on = i.match(pathname);
              return (
                <li key={i.href} className="relative">
                  {on ? <m.span layoutId="tab-capsule" transition={spring.snappy} className="absolute inset-0 circle bg-brand-tint" aria-hidden /> : null}
                  <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("press relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tracking-[0.01em]", on ? "text-ink" : "text-ink-3")}>
                    <Icon name={i.icon} size={24} filled={on} strokeWidth={on ? 1.9 : 1.75} style={{ ["--icon-cut" as string]: "var(--color-brand-tint)" }} />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </>
  );
}
