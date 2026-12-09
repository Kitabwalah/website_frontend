"use client";
import { asset } from "@/lib/assets";
/**
 * Refer and earn (app ReferEarnScreen: GET /users/referrals, plus
 * GET/POST /auth/referral to add a friend's code before the first order) and
 * notifications (GET /notifications, PATCH read / read-all, and
 * GET/PUT /users/notification-preferences).
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { Badge, Button, ButtonLink, EmptyState, IconTile, fieldClass } from "@/components/checkout/kit";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";
import { Lottie } from "@/components/motion/Lottie";
import { ErrorPanel, ListSkeleton, PageTitle } from "@/components/account/AccountShell";
import { notificationsApi, profileApi, referralCodeApi, type AppNotification, type NotificationPreferences } from "@/components/account/accountApi";
import { BellArt, PageBand, WavingMascot } from "./art";
import { useReferralSummary } from "./queries";
import s from "./profile.module.css";

/* -------------------------------- Refer and earn ------------------------------- */

export function ReferralsPage() {
  const q = useReferralSummary();
  const r = q.data;
  const reward = r ? toNumber(r.rewardPerReferral) : 0;
  const text = r ? r.shareMessage || `I buy my books on Kitabwalah. Use my code ${r.referralCode} when you sign up: ${SITE_URL}` : "";

  const copy = async (v: string, what: string) => {
    try {
      await navigator.clipboard.writeText(v);
      toast.ok(`${what} copied`);
    } catch {
      toast.info(v);
    }
  };
  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Kitabwalah", text });
      } catch {
        /* closed */
      }
    } else void copy(text, "Message");
  };

  return (
    <div className="space-y-5">
      <PageBand
        title="Refer and earn"
        sub={reward > 0 ? `Get ${rupees(reward)} in your wallet when a friend signs up with your code and places their first order.` : "Share your code with friends who buy books."}
        art={<Lottie src={asset("/illustrations/lottie/welcome.json")} loop className="h-[150px] w-[132px]" label="" />}
        tone="sameday"
      />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : r ? (
        <>
          <section className={cn(s.card, "p-5 sm:p-6")}>
            <p className="text-[13px] font-semibold text-ink-3">Your code</p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={() => copy(r.referralCode, "Code")} className={cn("flex h-14 flex-1 items-center justify-between gap-3 px-4 text-left", s.codeBox)} aria-label={`Copy code ${r.referralCode}`}>
                <span className={cn("text-[24px] text-ink", s.code)}>{r.referralCode}</span>
                <span className="flex items-center gap-1 text-[14px] font-semibold text-link">
                  <Icon name="copy" size={16} /> Copy
                </span>
              </button>
              <div className="flex gap-2">
                <Button size="lg" onClick={share} className="flex-1 sm:flex-none">
                  <Icon name="share" size={18} /> Share
                </Button>
                <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={cn("inline-flex h-[52px] flex-1 items-center justify-center gap-2 bg-ok-ground px-5 text-[17px] font-semibold text-ok sm:flex-none", s["r-md"])}>
                  <Icon name="whatsapp" size={18} /> WhatsApp
                </a>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-3 divide-x divide-line-soft border-t border-line-soft pt-4 text-center" /* slop-ok[three-up]: data row */>
              {[
                ["Friends joined", String(r.totalReferrals)],
                ["Rewarded", String(r.rewardedReferrals)],
                ["You earned", rupees(r.totalEarned)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dd className="text-[22px] font-bold tabular-nums text-ink">{v}</dd>
                  <dt className="text-[13px] text-ink-3">{k}</dt>
                </div>
              ))}
            </dl>
          </section>

          <ApplyFriendCode />

          <section>
            <h2 className="mb-2 px-1 text-[17px] font-bold text-ink">Friends</h2>
            {r.referrals.length ? (
              <ul className={cn("overflow-hidden", s.card)}>
                {r.referrals.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
                    <span className="grid h-10 w-10 shrink-0 place-items-center circle bg-brand-tint text-[16px] font-bold text-ink">{(f.name || "F").charAt(0).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{f.name}</span>
                      <span className="block text-[13px] text-ink-3">Joined {formatDate(f.joinedAt)}</span>
                    </span>
                    {f.rewarded ? <Badge tone="ok">{f.rewardEarned ? `You got ${rupees(f.rewardEarned)}` : "Rewarded"}</Badge> : <Badge>Waiting for first order</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <div className={cn(s.card, "flex items-center gap-4 p-5")}>
                <WavingMascot size={64} />
                <p className="text-[15px] text-ink-2">No one has joined with your code yet. Send it to a friend who buys books.</p>
              </div>
            )}
          </section>

          <ButtonLink href="/sell" variant="outline" className="w-full sm:w-auto">
            <Icon name="recycle" size={18} /> Sell used books as a reseller
          </ButtonLink>
        </>
      ) : null}
    </div>
  );
}

function ApplyFriendCode() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["referral-status"], queryFn: referralCodeApi.status, retry: false });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const st = q.data;
  if (!st || !st.enabled) return null;
  if (st.applied) {
    return (
      <div className={cn(s.card, "flex items-center gap-3 px-4 py-3")}>
        <IconTile icon="check" tint="ok" />
        <p className="text-[15px] text-ink-2">
          You joined with code <span className={cn("text-ink", s.code)}>{st.applied.code}</span>
          {st.applied.referrerName ? ` from ${st.applied.referrerName}` : ""}.
        </p>
      </div>
    );
  }
  if (!st.canApply) return null;
  const apply = async () => {
    setBusy(true);
    setErr(null);
    try {
      qc.setQueryData(["referral-status"], await referralCodeApi.apply(code));
      toast.ok("Code added");
    } catch (e) {
      setErr(errorMessage(e, "That code did not work."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={cn(s.card, "p-5")}>
      <h2 className="text-[17px] font-bold text-ink">Got a friend&apos;s code?</h2>
      <p className="mt-1 text-[14px] text-ink-3">
        Add it before your first order
        {st.rewards.newUserRupees > 0 ? ` and get ${rupees(st.rewards.newUserRupees)} in your wallet` : ""}
        {st.rewards.minOrderRupees > 0 ? ` on an order above ${rupees(st.rewards.minOrderRupees)}` : ""}.
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim().length >= 4) void apply();
        }}
      >
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="Friend's code" aria-label="Friend's referral code" maxLength={32} className={cn(fieldClass, "uppercase", s.code)} />
        <Button type="submit" disabled={code.trim().length < 4} loading={busy}>
          Apply
        </Button>
      </form>
      {err ? <p className="mt-2 text-[13px] text-bad">{err}</p> : null}
    </section>
  );
}

/* --------------------------------- Notifications ------------------------------- */

function noteIcon(n: AppNotification): IconName {
  if (n.data?.orderId || /order|ship|deliver/i.test(n.type)) return "box";
  if (/offer|promo|coupon/i.test(n.type)) return "tag";
  if (/wallet|refund/i.test(n.type)) return "wallet";
  return "bell";
}

export function NotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => notificationsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (l, all) => (all.length < l.totalPages ? all.length + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = q.data?.pages[0]?.unreadCount ?? 0;
  const refresh = () => {
    void q.refetch();
    void qc.invalidateQueries({ queryKey: ["notifications", "unread"] });
  };
  const open = (n: AppNotification) => {
    if (!n.isRead) void notificationsApi.markRead(n.id).then(refresh, () => undefined);
    if (n.data?.orderId) router.push(`/account/orders/${n.data.orderId}`);
    else if (typeof n.data?.link === "string" && n.data.link.startsWith("/")) router.push(n.data.link);
  };

  return (
    <div className="space-y-5">
      <PageTitle
        title="Notifications"
        action={
          unread > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => notificationsApi.markAllRead().then(refresh, (e) => toast.error(errorMessage(e)))}>
              Mark all as read
            </Button>
          ) : null
        }
      />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : items.length ? (
        <ul className={cn("overflow-hidden", s.card)}>
          {items.map((n) => (
            <li key={n.id} className="border-b border-line-soft last:border-0">
              <button type="button" onClick={() => open(n)} className={cn("flex w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-2", !n.isRead && "bg-brand-tint-2")}>
                <IconTile icon={noteIcon(n)} tint={n.isRead ? "slate" : "brand"} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[15px]", n.isRead ? "text-ink-2" : "font-bold text-ink")}>{n.title}</span>
                  <span className="mt-0.5 block text-[14px] text-ink-3">{n.body}</span>
                  <span className="mt-1 block text-[12px] text-ink-4">{formatDate(n.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                </span>
                {!n.isRead ? <span className="mt-2 h-2.5 w-2.5 shrink-0 circle bg-brand-dark" aria-label="Unread" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : !q.error ? (
        <div className={s.cardXl}>
          <EmptyState art={<BellArt className="mb-5" />} title="No notifications yet" body="Order updates and offers will show up here." />
        </div>
      ) : null}
      {q.hasNextPage ? (
        <div className="text-center">
          <Button variant="secondary" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
            Show more
          </Button>
        </div>
      ) : null}
      <Preferences />
    </div>
  );
}

const WHAT: { key: keyof NotificationPreferences; label: string; sub: string; icon: IconName }[] = [
  { key: "orderUpdates", label: "Order updates", sub: "Confirmed, shipped, delivered", icon: "box" },
  { key: "promotions", label: "Offers and new arrivals", sub: "Deals, coupons and new books", icon: "tag" },
];
const HOW: { key: keyof NotificationPreferences; label: string; icon: IconName }[] = [
  { key: "whatsappEnabled", label: "WhatsApp", icon: "whatsapp" },
  { key: "smsEnabled", label: "SMS", icon: "chat" },
  { key: "emailEnabled", label: "Email", icon: "mail" },
  { key: "pushEnabled", label: "App notifications", icon: "bell" },
];

function Preferences() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["prefs"], queryFn: profileApi.prefs });
  const toggle = async (k: keyof NotificationPreferences, v: boolean) => {
    const prev = q.data;
    if (prev) qc.setQueryData(["prefs"], { ...prev, [k]: v });
    try {
      qc.setQueryData(["prefs"], await profileApi.updatePrefs({ [k]: v }));
    } catch (e) {
      if (prev) qc.setQueryData(["prefs"], prev);
      toast.error(errorMessage(e));
    }
  };
  const row = (key: keyof NotificationPreferences, label: string, icon: IconName, sub?: string) => (
    <div key={key} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0">
      <IconTile icon={icon} tint="slate" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] text-ink">{label}</span>
        {sub ? <span className="block text-[13px] text-ink-3">{sub}</span> : null}
      </span>
      <Toggle checked={!!q.data?.[key]} onChange={(v) => toggle(key, v)} label={label} />
    </div>
  );
  return (
    <section className="space-y-4">
      <h2 className="px-1 text-[20px] font-bold text-ink">Notification settings</h2>
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.error ? (
        <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.data ? (
        <>
          <div>
            <h3 className="mb-1.5 px-1 text-[13px] font-semibold text-ink-3">What we send</h3>
            <div className={cn("overflow-hidden", s.card)}>{WHAT.map((p) => row(p.key, p.label, p.icon, p.sub))}</div>
          </div>
          <div>
            <h3 className="mb-1.5 px-1 text-[13px] font-semibold text-ink-3">How we reach you</h3>
            <div className={cn("overflow-hidden", s.card)}>{HOW.map((p) => row(p.key, p.label, p.icon))}</div>
          </div>
        </>
      ) : null}
    </section>
  );
}
