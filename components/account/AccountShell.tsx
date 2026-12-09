"use client";
/** Account layout: login gate, left nav on desktop, plain list on phones
 *  (the overview page doubles as the menu; sub-pages get a back link). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/format";
import { Button, EmptyState, IconTile, Row, Skeleton } from "@/components/checkout/kit";
import type { Tint } from "@/components/checkout/kit";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Container } from "@/components/ui/primitives";

export const ACCOUNT_NAV: { href: string; label: string; icon: IconName; tint?: Tint; group?: number }[] = [
  { href: "/account", label: "Profile", icon: "user", tint: "slate", group: 0 },
  { href: "/account/orders", label: "Orders", icon: "box", tint: "brand", group: 1 },
  { href: "/account/returns", label: "Returns", icon: "return", tint: "warn", group: 1 },
  { href: "/account/refunds", label: "Refunds", icon: "wallet", tint: "ok", group: 1 },
  { href: "/account/wishlist", label: "Wishlist", icon: "heart", tint: "bad", group: 1 },
  { href: "/account/wallet", label: "Wallet", icon: "wallet", tint: "brand", group: 2 },
  { href: "/account/coupons", label: "Coupons", icon: "tag", tint: "ok", group: 2 },
  { href: "/account/gift-cards", label: "Gift cards", icon: "gift", tint: "request", group: 2 },
  { href: "/account/referrals", label: "Refer and earn", icon: "share", tint: "print", group: 2 },
  { href: "/account/addresses", label: "Addresses", icon: "pin", tint: "print", group: 3 },
  { href: "/account/reviews", label: "My reviews", icon: "star", tint: "used", group: 3 },
  { href: "/account/notifications", label: "Notifications", icon: "bell", tint: "sameday", group: 3 },
  { href: "/account/billing", label: "GST billing details", icon: "doc", tint: "slate", group: 3 },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user);
  const openLogin = useAuth((s) => s.openLogin);
  const logout = useAuth((s) => s.logout);
  const path = usePathname();
  const isRoot = path === "/account";

  if (!hydrated) {
    return (
      <Container className="py-6">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <Skeleton className="h-96 rounded-lg" />
      </Container>
    );
  }

  if (!token) {
    return (
      <Container className="py-6">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <div className="mx-auto max-w-xl rounded-2xl bg-surface">
          <EmptyState
            art={
              <span className="mb-6 grid h-24 w-24 place-items-center circle bg-brand-tint text-ink" aria-hidden>
                <Icon name="user" size={44} strokeWidth={1.5} />
              </span>
            }
            title="Log in to your account"
            body="See your orders, track deliveries, manage addresses and your wallet. Use the same number as the Kitabwalah app."
            action={
              <Button size="lg" onClick={() => openLogin()}>
                Log in
              </Button>
            }
          />
        </div>
      </Container>
    );
  }

  const name = (user?.displayName as string | undefined) || user?.name || null;
  const active = (href: string) => (href === "/account" ? path === "/account" : path === href || path.startsWith(`${href}/`));

  return (
    <Container className="py-4 lg:py-6">
      <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-[124px] space-y-4">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <div className="flex items-center gap-3 rounded-lg bg-surface p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center circle bg-brand text-[18px] font-bold text-ink">{(name ?? "K").slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0">
                <span className="block text-[13px] text-ink-3">Hello</span>
                <span className="block truncate text-[16px] font-semibold text-ink">{name ?? user?.phone ?? "Your account"}</span>
              </span>
            </div>
            <nav aria-label="Account" className="space-y-4">
              {[0, 1, 2, 3].map((g) => (
                /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
                <ul key={g} className="overflow-hidden rounded-lg bg-surface py-1">
                  {ACCOUNT_NAV.filter((x) => x.group === g).map((x) => (
                    <li key={x.href}>
                      <Link
                        href={x.href}
                        aria-current={active(x.href) ? "page" : undefined}
                        // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
                        className={cn("mx-1 flex items-center gap-3 rounded-md px-3 py-2 text-[15px] transition-colors", active(x.href) ? "bg-brand-tint font-semibold text-ink" : "text-ink hover:bg-surface-2")}
                      >
                        <IconTile icon={x.icon} tint={x.tint} />
                        {x.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <button type="button" onClick={() => void logout()} className="flex w-full items-center gap-3 rounded-lg bg-surface px-4 py-3 text-left text-[15px] font-semibold text-bad hover:bg-surface-2">
                <IconTile icon="logout" tint="bad" />
                Log out
              </button>
            </nav>
          </div>
        </aside>
        <div className="min-w-0">
          {!isRoot ? (
            <Link href="/account" className="-ml-1 mb-2 inline-flex h-11 items-center gap-0.5 text-[17px] text-link lg:hidden">
              <Icon name="chevronLeft" size={22} strokeWidth={2.25} /> Account
            </Link>
          ) : null}
          {children}
        </div>
      </div>
    </Container>
  );
}

/** Mobile menu list shown under the profile on /account. */
export function AccountMenuList() {
  const logout = useAuth((s) => s.logout);
  return (
    <nav aria-label="Account" className="space-y-6 lg:hidden">
      {[1, 2, 3].map((g) => (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div key={g} className="overflow-hidden rounded-lg bg-surface">
          {ACCOUNT_NAV.filter((x) => x.group === g).map((x) => (
            <Row key={x.href} href={x.href} icon={x.icon} tint={x.tint} title={x.label} />
          ))}
        </div>
      ))}
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <div className="overflow-hidden rounded-lg bg-surface">
        <Row icon="logout" tint="bad" title="Log out" danger onClick={() => void logout()} />
      </div>
    </nav>
  );
}

export function PageTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.012em] text-ink sm:text-[34px] sm:leading-[40px]">{title}</h1>
      {action}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
  return <section className={cn("rounded-lg bg-surface p-4 sm:p-5", className)}>{children}</section>;
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <Skeleton key={i} className="h-24 rounded-lg" />
      ))}
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <div className="flex items-center justify-between gap-3 rounded-md bg-bad-ground px-4 py-3 text-[14px] text-bad">
      {message}
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
