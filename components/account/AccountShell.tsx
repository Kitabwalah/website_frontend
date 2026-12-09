"use client";
/** Account layout: login gate, left nav on desktop, plain list on phones
 *  (the overview page doubles as the menu; sub-pages get a back link). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";

export const ACCOUNT_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/account", label: "Profile", icon: "user" },
  { href: "/account/orders", label: "Orders", icon: "box" },
  { href: "/account/returns", label: "Returns", icon: "return" },
  { href: "/account/refunds", label: "Refunds", icon: "wallet" },
  { href: "/account/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/account/wallet", label: "Wallet", icon: "wallet" },
  { href: "/account/coupons", label: "Coupons", icon: "tag" },
  { href: "/account/gift-cards", label: "Gift cards", icon: "gift" },
  { href: "/account/addresses", label: "Addresses", icon: "pin" },
  { href: "/account/reviews", label: "My reviews", icon: "star" },
  { href: "/account/referrals", label: "Refer and earn", icon: "share" },
  { href: "/account/notifications", label: "Notifications", icon: "bell" },
  { href: "/account/billing", label: "GST billing details", icon: "doc" },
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
        <Skeleton className="h-96 rounded-lg" />
      </Container>
    );
  }

  if (!token) {
    return (
      <Container className="py-6">
        <div className="mx-auto max-w-lg rounded-lg bg-surface">
          <EmptyState
            icon={<Icon name="user" size={44} />}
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
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-[124px] rounded-lg bg-surface p-2">
            <div className="border-b border-line px-3 pb-3 pt-2">
              <p className="text-[12px] text-ink-3">Hello</p>
              <p className="truncate text-[15px] font-extrabold">{name ?? user?.phone ?? "Your account"}</p>
            </div>
            <nav aria-label="Account" className="mt-1">
              {ACCOUNT_NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-[14px]", active(n.href) ? "bg-yellow-ground font-bold text-ink" : "text-ink-2 hover:bg-surface-2")}
                >
                  <Icon name={n.icon} size={18} className="text-ink-3" />
                  {n.label}
                </Link>
              ))}
              <button type="button" onClick={() => void logout()} className="mt-1 flex w-full items-center gap-3 rounded-md border-t border-line px-3 py-2.5 text-left text-[14px] text-ink-2 hover:bg-surface-2">
                <Icon name="logout" size={18} className="text-ink-3" />
                Log out
              </button>
            </nav>
          </div>
        </aside>
        <div className="min-w-0">
          {!isRoot ? (
            <Link href="/account" className="mb-2 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 lg:hidden">
              <Icon name="chevronLeft" size={16} /> Account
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
    <nav aria-label="Account" className="rounded-lg bg-surface lg:hidden">
      <ul className="divide-y divide-line">
        {ACCOUNT_NAV.slice(1).map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="flex items-center gap-3 px-4 py-3.5 text-[15px] text-ink">
              <Icon name={n.icon} size={20} className="text-ink-3" />
              <span className="flex-1">{n.label}</span>
              <Icon name="chevronRight" size={16} className="text-ink-4" />
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => void logout()} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] text-ink">
            <Icon name="logout" size={20} className="text-ink-3" />
            Log out
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function PageTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h1 className="text-xl font-extrabold">{title}</h1>
      {action}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-lg bg-surface p-4", className)}>{children}</section>;
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-lg" />
      ))}
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-bad-ground px-4 py-3 text-[14px] text-bad">
      {message}
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
