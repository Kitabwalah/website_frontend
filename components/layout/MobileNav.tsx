"use client";
/**
 * Bottom navigation on phones (Myntra / the app's tab bar): Home, Categories,
 * Print, Used books, Account. Hidden from md up and on checkout, where the
 * sticky pay bar owns the bottom edge. Pages get bottom padding through the
 * spacer so content never hides behind it.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui/Icon";

const ITEMS: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Home", icon: "home", match: (p) => p === "/" },
  { href: "/shop", label: "Categories", icon: "grid", match: (p) => p.startsWith("/shop") || p.startsWith("/product-category") },
  { href: "/print", label: "Print", icon: "printer", match: (p) => p.startsWith("/print") },
  { href: "/used-books", label: "Used books", icon: "recycle", match: (p) => p.startsWith("/used-books") },
  { href: "/account", label: "Account", icon: "user", match: (p) => p.startsWith("/account") },
];

/** Routes with their own sticky bottom bar. */
// Pages with their own sticky bottom bar (cart checkout bar, product buy bar).
const HIDDEN = [/^\/checkout/, /^\/order\//, /^\/cart/, /^\/product\//];

export const MOBILE_NAV_HEIGHT = 60;

export function MobileNav() {
  const pathname = usePathname() ?? "/";
  if (HIDDEN.some((r) => r.test(pathname))) return null;
  return (
    <>
      <div className="h-[calc(60px+env(safe-area-inset-bottom))] md:hidden" aria-hidden />
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid h-[60px] grid-cols-5">
          {ITEMS.map((i) => {
            const on = i.match(pathname);
            return (
              <li key={i.href}>
                <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-ink" : "text-ink-3")}>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-sm", on && "bg-yellow-ground")}>
                    <Icon name={i.icon} size={21} strokeWidth={on ? 2.1 : 1.75} />
                  </span>
                  {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
