"use client";
import { SectionBoundary } from "@/components/ui/SectionBoundary";
/**
 * /account: the app's Profile screen on the web (screens/ProfileWithLogin).
 * Library-card hero, quick tiles, quick stats (only numbers the API gives),
 * quick actions, then the grouped settings from sections.ts. On desktop the
 * side nav already lists the account rows, so those groups show on phones only.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { Badge, IconTile, Row, Skeleton } from "@/components/checkout/kit";
import { Icon, type IconName } from "@/components/ui/Icon";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { ErrorPanel } from "@/components/account/AccountShell";
import { useQuery } from "@tanstack/react-query";
import { profileApi, referralCodeApi } from "@/components/account/accountApi";
import { ART, Art, WavingMascot } from "./art";
import { ContactSheet, EditProfileSheet, FeedbackSheet, ShareSheet, displayName } from "./ProfileSheets";
import { PROFILE_SECTIONS, type ProfileAction, type ProfileItem } from "./sections";
import { useBooksDonated, useOrderSummary, useProfile, useReferralSummary, useWalletBalance, useWishlistCount } from "./queries";
import s from "./profile.module.css";

/** Groups the desktop side nav already covers. */
const NAV_COVERED = new Set(["your_account", "rewards", "preferences"]);

export function ProfileScreen() {
  const router = useRouter();
  const user = useAuth((st) => st.user);
  const logout = useAuth((st) => st.logout);
  const profile = useProfile();
  const wallet = useWalletBalance();
  const wish = useWishlistCount();
  const orders = useOrderSummary();
  const donated = useBooksDonated();
  const refs = useReferralSummary();
  const billing = useQuery({ queryKey: ["billing"], queryFn: profileApi.billing, staleTime: 5 * 60_000, retry: false });
  const refStatus = useQuery({ queryKey: ["referral-status"], queryFn: referralCodeApi.status, staleTime: 5 * 60_000, retry: false });
  const [sheet, setSheet] = useState<"edit" | ProfileAction | null>(null);
  const p = profile.data;

  const doAction = (a: ProfileAction) => {
    if (a === "logout") {
      void logout().then(() => router.push("/"));
      return;
    }
    setSheet(a);
  };

  const extra = (it: ProfileItem): { subtitle?: string; value?: ReactNode } => {
    switch (it.id) {
      case "my_orders":
        return orders.data?.active ? { value: <Badge tone="brand">{orders.data.active} active</Badge> } : {};
      case "wishlist":
        return wish.data != null ? { subtitle: wish.data > 0 ? `${wish.data} ${wish.data === 1 ? "book" : "books"} saved` : "No books saved" } : {};
      case "wallet":
        return wallet.data != null ? { value: <span className="tabular-nums">{rupees(wallet.data)}</span> } : {};
      case "refer_earn":
        return p?.referralCode ? { subtitle: `Your code ${p.referralCode}` } : {};
      case "gst_details":
        return billing.data?.gstin ? { subtitle: `GSTIN ${billing.data.gstin}` } : {};
      case "donate_books":
        return donated.data ? { subtitle: `${donated.data} ${donated.data === 1 ? "book" : "books"} donated so far` } : {};
      default:
        return {};
    }
  };

  const stats: { label: string; value: string }[] = [];
  if (orders.data) stats.push({ label: orders.data.total === 1 ? "Order placed" : "Orders placed", value: String(orders.data.total) });
  if (donated.data != null) stats.push({ label: "Books donated", value: String(donated.data) });
  if (refs.data && toNumber(refs.data.totalEarned) > 0) stats.push({ label: "Earned from friends", value: rupees(refs.data.totalEarned) });

  return (
    <div className="space-y-5">
      <h1 className="sr-only">Your profile</h1>
      {profile.error && !p ? <ErrorPanel message={errorMessage(profile.error)} onRetry={() => void profile.refetch()} /> : null}

<SectionBoundary name="hero">
            <Hero
        loading={profile.isLoading}
        name={displayName(p, (user?.displayName as string | undefined) ?? user?.name ?? null)}
        phone={p?.phone ?? (user?.phone as string | undefined) ?? null}
        email={p?.email ?? null}
        since={p?.createdAt ?? null}
        photo={p?.profilePicture ?? null}
        onEdit={p ? () => setSheet("edit") : undefined}
      />

      </SectionBoundary>
      {/* Quick tiles (app QuickTiles + wallet balance) */}
<SectionBoundary name="tiles">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" /* slop-ok[three-up]: data tiles, not feature cards */>
        <Tile href="/account/wallet" icon="wallet" tint="brand" label="Wallet" i={1}>
          {wallet.data != null ? <NumberRoll value={wallet.data} format={(n) => rupees(n)} /> : wallet.isLoading ? <Skeleton className="h-6 w-16 rounded-xs" /> : null}
        </Tile>
        <Tile href="/account/orders" icon="box" tint="print" label="Orders" i={2}>
          {orders.data ? (orders.data.active ? `${orders.data.active} on the way` : orders.data.total ? String(orders.data.total) : null) : null}
        </Tile>
        <Tile href="/account/wishlist" icon="heart" tint="bad" label="Wishlist" i={3}>
          {wish.data != null && wish.data > 0 ? String(wish.data) : null}
        </Tile>
        <Tile href="/support" icon="chat" tint="ok" label="Support" i={4} />
      </div>
      </SectionBoundary>

<SectionBoundary name="stats">
            {stats.length ? (
        <section className={cn("flex items-center gap-4 p-4", s.stats, s.rise)} style={{ ["--i" as string]: 5 }}>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-bold text-ink">Quick stats</h2>
            <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
              {stats.map((x) => (
                <div key={x.label}>
                  <dd className="text-[22px] font-bold leading-[28px] tabular-nums text-ink">{x.value}</dd>
                  <dt className="text-[13px] text-ink-3">{x.label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <Art {...ART.booksBox} height={84} className="hidden shrink-0 sm:block" />
        </section>
      ) : null}
      </SectionBoundary>

<SectionBoundary name="referral">
            {refStatus.data?.enabled && refStatus.data.canApply ? (
        <Link href="/account/referrals" className={cn("flex items-center gap-3 p-4 transition-colors hover:bg-surface-2", s.card)}>
          <IconTile icon="gift" tint="sameday" size={40} />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-semibold text-ink">Got a friend&apos;s referral code?</span>
            <span className="block text-[13px] text-ink-3">
              {(refStatus.data.rewards?.newUserRupees ?? 0) > 0 ? `Add it before your first order and get ${rupees(refStatus.data.rewards.newUserRupees)} in your wallet.` : "Add it before your first order."}
            </span>
          </span>
          <Icon name="chevronRight" size={16} className="text-ink-4" />
        </Link>
      ) : null}
      </SectionBoundary>

      {/* Quick actions (app QuickActions) */}
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <ActionChip href="/account/orders" icon="return" label="Buy again" />
        <ActionChip href="/used-books/sell?tab=donate" icon="heart" label="Donate books" />
        <ActionChip href="/print" icon="printer" label="Print notes" />
        <ActionChip href="/gift-cards" icon="gift" label="Send a gift card" />
      </div>

      {/* Grouped settings */}
<SectionBoundary name="settings">
            <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {PROFILE_SECTIONS.map((sec) => (
          <section key={sec.id} className={cn(NAV_COVERED.has(sec.id) && "lg:hidden")}>
            <div className="mb-2 flex items-end justify-between px-1">
              <h2 className="text-[17px] font-bold text-ink">{sec.title}</h2>
            </div>
            <div className={cn("overflow-hidden", s.card)}>
              {sec.id === "help_support" ? (
                <div className="flex items-center gap-3 border-b border-line-soft bg-brand-tint-2 px-4 py-3">
                  <WavingMascot size={44} />
                  <p className="text-[14px] text-ink-2">Stuck on an order? Ask us here.</p>
                </div>
              ) : null}
              {sec.items.map((it) => {
                const x = extra(it);
                return (
                  <Row
                    key={it.id}
                    icon={it.icon}
                    tint={it.tint}
                    title={it.title}
                    subtitle={x.subtitle}
                    value={x.value}
                    danger={it.danger}
                    href={it.href}
                    external={it.external}
                    chevron={!!it.action && it.action !== "logout"}
                    onClick={it.action ? () => doAction(it.action!) : undefined}
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>
      </SectionBoundary>

      <footer className="border-t border-line pb-2 pt-8 text-center">
        <p className="text-[18px] font-bold text-ink/35">Kitabwalah.com</p>
      </footer>

      {p && sheet === "edit" ? <EditProfileSheet open onClose={() => setSheet(null)} profile={p} /> : null}
      <ContactSheet open={sheet === "contact"} onClose={() => setSheet(null)} />
      <ShareSheet open={sheet === "share"} onClose={() => setSheet(null)} code={p?.referralCode} />
      <FeedbackSheet open={sheet === "feedback"} onClose={() => setSheet(null)} />
    </div>
  );
}

function Hero({ loading, name, phone, email, since, photo, onEdit }: { loading: boolean; name: string; phone: string | null; email: string | null; since: string | null; photo: string | null; onEdit?: () => void }) {
  const initial = (name || "K").trim().charAt(0).toUpperCase();
  return (
    <section className={cn(s.hero, "px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6")}>
      <div className={s.holes} aria-hidden>
        <span />
        <span />
      </div>
      <p className="relative z-[1] text-[13px] font-bold text-brand">Kitabwalah reader</p>
      <div className="relative z-[1] mt-4 flex items-center gap-4 pr-16 sm:pr-28">
        <span className={s.avatar} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" /> : initial}
        </span>
        <div className="min-w-0">
          {loading && !name ? (
            <>
              <span className="block h-6 w-40 rounded-xs bg-surface/15" />
              <span className="mt-2 block h-4 w-28 rounded-xs bg-surface/10" />
            </>
          ) : (
            <>
              <p className="truncate text-[22px] font-extrabold leading-[28px] tracking-[-0.02em] sm:text-[26px] sm:leading-[32px]">{name || "Add your name"}</p>
              {phone ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-[14px] text-surface/75">
                  <Icon name="phone" size={14} /> +91 {phone}
                </p>
              ) : null}
              {email ? (
                <p className="flex items-center gap-1.5 truncate text-[14px] text-surface/75">
                  <Icon name="mail" size={14} /> <span className="truncate">{email}</span>
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
      <div className="relative z-[1] mt-5 flex flex-wrap items-center gap-3">
        {onEdit ? (
          <button type="button" onClick={onEdit} className={s.editBtn}>
            <Icon name="edit" size={14} /> Edit profile
          </button>
        ) : null}
        {since ? <span className="text-[13px] text-surface/60">Member since {formatDate(since, { month: "long", year: "numeric" })}</span> : null}
      </div>
      <div className={s.mascotWrap}>
        <span className="hidden sm:block">
          <WavingMascot size={96} />
        </span>
        <span className="sm:hidden">
          <WavingMascot size={72} />
        </span>
      </div>
    </section>
  );
}

function Tile({ href, icon, tint, label, children, i }: { href: string; icon: IconName; tint: "brand" | "print" | "bad" | "ok"; label: string; children?: ReactNode; i: number }) {
  return (
    <Link href={href} className={cn(s.tile, s.rise)} style={{ ["--i" as string]: i }}>
      <IconTile icon={icon} tint={tint} size={40} />
      <span className="mt-auto text-[15px] font-semibold text-ink">{label}</span>
      <span className="min-h-[20px] text-[15px] font-bold tabular-nums text-ink-2">{children}</span>
    </Link>
  );
}

function ActionChip({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  return (
    <Link href={href} className={s.chip}>
      <span className={s.chipIcon}>
        <Icon name={icon} size={16} />
      </span>
      {label}
    </Link>
  );
}
