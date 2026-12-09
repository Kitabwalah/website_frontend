"use client";
import { SectionBoundary } from "@/components/ui/SectionBoundary";
/**
 * Account layout: login gate, a left nav on desktop (grouped like the app's
 * Profile sections, with the live wallet balance), and a single column on
 * phones where /account itself is the menu. Every page opens with an art band
 * (PageTitle picks the app illustration for the route).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn, rupees } from "@/lib/format";
import { Button, EmptyState, IconTile, Skeleton } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { Container } from "@/components/ui/primitives";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { ART, Art, BellArt, CouponArt, PageBand, ReceiptArt, ShieldArt, WalletArt, WavingMascot } from "@/components/profile/art";
import { NAV_GROUPS } from "@/components/profile/sections";
import { useProfile, useUnreadCount, useWalletBalance } from "@/components/profile/queries";
import s from "@/components/profile/profile.module.css";

export function AccountShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const token = useAuth((st) => st.token);
  const openLogin = useAuth((st) => st.openLogin);
  const path = usePathname();
  const isRoot = path === "/account";

  if (!hydrated) {
    return (
      <Container className="py-6">
        <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
          <Skeleton className={cn("hidden h-[520px] lg:block", s["r-lg"])} />
          <div className="space-y-4">
            <Skeleton className={cn("h-48", s["r-xl"])} />
            <Skeleton className={cn("h-24", s["r-lg"])} />
            <Skeleton className={cn("h-64", s["r-lg"])} />
          </div>
        </div>
      </Container>
    );
  }

  if (!token) {
    return (
      <Container className="py-6">
        <div className={cn("mx-auto max-w-xl", s.cardXl)}>
          <EmptyState
            art={<Art {...ART.signUp} height={150} className="mb-5" priority />}
            title="Log in to your account"
            body="See your orders, wallet, coupons and gift cards. Use the same number as the Kitabwalah app."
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

  return (
    <Container className="py-4 lg:py-6">
      <div className="grid gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
        <SideNav path={path} />
        <div className="min-w-0">
          {!isRoot ? (
            <Link href="/account" className="-ml-1 mb-2 inline-flex h-11 items-center gap-0.5 text-[17px] text-link lg:hidden">
              <Icon name="chevronLeft" size={22} strokeWidth={2.25} /> Profile
            </Link>
          ) : null}
          <SectionBoundary name="account-page">{children}</SectionBoundary>
        </div>
      </div>
    </Container>
  );
}

function SideNav({ path }: { path: string }) {
  const user = useAuth((st) => st.user);
  const logout = useAuth((st) => st.logout);
  const profile = useProfile();
  const wallet = useWalletBalance();
  const unread = useUnreadCount();
  const name = profile.data?.displayName || (user?.displayName as string | undefined) || user?.name || null;
  const active = (href: string) => {
    const base = href.split("?")[0];
    return base === "/account" ? path === "/account" : path === base || path.startsWith(`${base}/`);
  };

  return (
    <aside className="hidden lg:block">
      <div className="no-scrollbar sticky top-[124px] max-h-[calc(100dvh-140px)] space-y-4 overflow-y-auto pb-6">
        <Link href="/account" aria-current={path === "/account" ? "page" : undefined} className={cn(s.hero, "flex items-center gap-3 p-4")}>
          <span className={cn(s.avatar, "!h-12 !w-12 !text-[20px]")} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {profile.data?.profilePicture ? <img src={profile.data.profilePicture} alt="" /> : (name ?? "K").charAt(0).toUpperCase()}
          </span>
          <span className="relative z-[1] min-w-0">
            <span className="block truncate text-[16px] font-bold">{name ?? "Your profile"}</span>
            <span className="block text-[13px] text-surface/70">View profile</span>
          </span>
        </Link>
        <Link href="/account/wallet" className={cn(s.card, "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2")}>
          <IconTile icon="wallet" tint="brand" />
          <span className="flex-1 text-[15px] text-ink">Wallet balance</span>
          <span className="text-[16px] font-bold text-ink">{wallet.data != null ? <NumberRoll value={wallet.data} format={(n) => rupees(n)} /> : "..."}</span>
        </Link>
        <nav aria-label="Account" className="space-y-4">
          {NAV_GROUPS.map((g, gi) => (
            <ul key={gi} className={cn("overflow-hidden py-1", s.card)}>
              {g.map((x) => (
                <li key={x.id}>
                  <Link
                    href={x.href!}
                    aria-current={active(x.href!) ? "page" : undefined}
                    className={cn("mx-1 flex items-center gap-3 px-3 py-2 text-[15px] transition-colors", s["r-md"], active(x.href!) ? "bg-brand-tint font-semibold text-ink" : "text-ink hover:bg-surface-2")}
                  >
                    <IconTile icon={x.icon} tint={x.tint} />
                    <span className="flex-1">{x.title}</span>
                    {x.id === "notifications" && unread.data ? <span className="grid h-5 min-w-5 place-items-center circle bg-bad px-1.5 text-[11px] font-bold text-surface">{unread.data > 99 ? "99+" : unread.data}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
          <button type="button" onClick={() => void logout()} className={cn("flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] font-semibold text-bad hover:bg-surface-2", s.card)}>
            <IconTile icon="logout" tint="bad" />
            Log out
          </button>
        </nav>
      </div>
    </aside>
  );
}

/* ------------------------------ Page header art ------------------------------ */

type Band = { art: ReactNode; tone: Parameters<typeof PageBand>[0]["tone"]; sub: string };

function bandFor(path: string): Band | null {
  const p = path.replace(/\/+$/, "");
  if (p === "/account/orders") return { art: <Art {...ART.emptyOrders} height={124} />, tone: "used", sub: "Track, cancel or return what you ordered on the website or the app." };
  if (p === "/account/returns") return { art: <Art {...ART.booksBox} height={124} />, tone: "sameday", sub: "Your return requests and where each one is." };
  if (p === "/account/refunds") return { art: <WalletArt />, tone: "ok", sub: "Money on its way back to you, and where it goes." };
  if (p === "/account/wishlist") return { art: <Art {...ART.wishlist} height={124} />, tone: "brand", sub: "Books you saved for later." };
  if (p === "/account/addresses") return { art: <Art {...ART.location} height={84} />, tone: "print", sub: "Where we deliver your books." };
  if (p === "/account/reviews") return { art: <Art {...ART.reviews} height={118} />, tone: "used", sub: "Reviews you wrote for books you bought." };
  if (p === "/account/billing") return { art: <ReceiptArt />, tone: "white", sub: "Add your GSTIN and business name. Your GST invoices will carry it." };
  if (p === "/account/delete") return { art: <ShieldArt />, tone: "bad", sub: "Read this before you go." };
  if (p === "/account/notifications") return { art: <BellArt />, tone: "sameday", sub: "Order updates and offers, and how you want to get them." };
  if (p === "/account/coupons") return { art: <CouponArt />, tone: "ok", sub: "Scratch a card to see your offer." };
  if (p === "/account/wallet") return { art: <WalletArt />, tone: "brand", sub: "Pay for orders with your balance." };
  return null;
}

/** Page header: an art band for known routes, a plain large title otherwise. */
export function PageTitle({ title, action, sub }: { title: string; action?: ReactNode; sub?: string }) {
  const path = usePathname();
  const band = bandFor(path);
  if (band) {
    return (
      <div className="mb-5">
        <PageBand title={title} sub={sub ?? band.sub} art={band.art} tone={band.tone} action={action} />
      </div>
    );
  }
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.012em] text-ink sm:text-[34px] sm:leading-[40px]">{title}</h1>
      {action}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("p-4 sm:p-5", s.card, className)}>{children}</section>;
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn("h-24", s["r-lg"])} />
      ))}
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className={cn("flex items-center gap-3 bg-bad-ground px-4 py-3 text-[14px] text-bad", s["r-md"])} role="alert">
      <WavingMascot size={36} />
      <span className="flex-1">{message}</span>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/** Empty state on a white card with the app's art. */
export function EmptyCard({ art, title, body, action }: { art: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className={s.cardXl}>
      <EmptyState art={<div className="mb-5">{art}</div>} title={title} body={body} action={action} />
    </div>
  );
}
