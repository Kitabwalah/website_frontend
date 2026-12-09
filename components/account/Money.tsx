"use client";
/** Wallet (balance, ledger, top-up), coupons, gift cards (buy, redeem, list) and refunds. */
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate, rupees } from "@/lib/format";
import { assertIntent, newIdempotencyKey, openRazorpay, takeLastFailure } from "@/lib/payments";
import { Button, EmptyState, Input } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { couponHeadline, getCoupons } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, PageTitle, Panel } from "./AccountShell";
import { Chip } from "./orderBits";
import { giftCardApi, REFUND_METHOD, REFUND_SOURCE, REFUND_STATUS, refundsApi, TXN_LABEL, walletApi, type RefundView } from "./accountApi";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function usePrefill() {
  const user = useAuth((s) => s.user);
  return { name: (user?.displayName as string) ?? user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null };
}

/* --------------------------------- Wallet --------------------------------- */

export function Wallet() {
  const qc = useQueryClient();
  const prefill = usePrefill();
  const [type, setType] = useState<"" | "credit" | "debit">("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const q = useInfiniteQuery({
    queryKey: ["wallet", type],
    queryFn: ({ pageParam }) => walletApi.get({ page: pageParam, limit: 20, type: type || undefined }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page < l.totalPages ? l.page + 1 : undefined),
  });
  const balance = q.data?.pages[0]?.balance;
  const txns = q.data?.pages.flatMap((p) => p.transactions) ?? [];
  const n = Number(amount);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && n >= 10 && n <= 50000;

  const topup = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const { topupId, intent } = await walletApi.topup(n);
      const r = await openRazorpay(assertIntent(intent, "top-up"), { description: "Add money to Kitabwalah wallet", prefill });
      if (r.status !== "success") {
        setMsg({ ok: false, text: (r.status === "failed" ? r.message : takeLastFailure()) ?? "Payment was not completed." });
        return;
      }
      let credited = false;
      try {
        const v = await walletApi.verify(r.response);
        credited = v.credited || v.alreadyCredited;
      } catch {
        for (let i = 0; i < 6 && !credited; i++) {
          await sleep(2500);
          credited = (await walletApi.status(topupId).catch(() => null))?.credited ?? false;
        }
      }
      setMsg(credited ? { ok: true, text: `${rupees(n)} added to your wallet.` } : { ok: false, text: "We could not confirm the top-up yet. It will show here within a few minutes." });
      if (credited) setAmount("");
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e, "Could not start the top-up.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <PageTitle title="Wallet" />
      <Panel>
        <p className="text-[13px] text-ink-3">Balance</p>
        <p className="text-3xl font-bold tabular-nums">{balance != null ? rupees(balance) : "..."}</p>
        <p className="mt-1 text-[13px] text-ink-3">Use it at checkout. Refunds to the wallet arrive instantly.</p>
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void topup();
          }}
        >
          <div className="w-full max-w-[220px]">
            <Input label="Add money" name="amount" inputMode="decimal" placeholder="Amount in ₹" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} hint="₹10 to ₹50,000" />
          </div>
          <Button type="submit" disabled={!valid} loading={busy} className="mb-[22px]">
            Add money
          </Button>
        </form>
        {msg ? <p className={cn("text-[13px]", msg.ok ? "text-ok" : "text-bad")}>{msg.text}</p> : null}
      </Panel>
      <Panel>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold">Transactions</h2>
          <div className="flex gap-1">
            {(["", "credit", "debit"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={cn("h-8 rounded-sm px-3 text-[13px] font-semibold", type === t ? "bg-ink text-surface" : "text-ink-2 hover:bg-surface-2")}>
                {t === "" ? "All" : t === "credit" ? "Money in" : "Money out"}
              </button>
            ))}
          </div>
        </div>
        {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
        {q.isLoading ? (
          <ListSkeleton rows={3} />
        ) : txns.length ? (
          <ul className="divide-y divide-line">
            {txns.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{t.description || TXN_LABEL[t.source ?? ""] || (t.type === "credit" ? "Money added" : "Money used")}</p>
                  <p className="text-[12px] text-ink-3">
                    {formatDate(t.createdAt, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
                    {t.orderId ? (
                      <>
                        {" "}
                        <Link href={`/account/orders/${t.orderId}`} className="underline">
                          View order
                        </Link>
                      </>
                    ) : null}
                  </p>
                </div>
                <span className="text-right">
                  <span className={cn("block text-[14px] font-bold tabular-nums", t.type === "credit" ? "text-ok" : "text-ink")}>
                    {t.type === "credit" ? "+" : "-"}
                    {rupees(t.amount)}
                  </span>
                  {t.balanceAfter ? <span className="block text-[11px] text-ink-3">Balance {rupees(t.balanceAfter)}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-[14px] text-ink-3">No transactions yet.</p>
        )}
        {q.hasNextPage ? (
          <div className="mt-2 text-center">
            <Button variant="secondary" size="sm" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
              Show more
            </Button>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}

/* --------------------------------- Coupons --------------------------------- */

export function Coupons() {
  const [tab, setTab] = useState<"available" | "used">("available");
  const q = useQuery({ queryKey: ["coupons"], queryFn: getCoupons });
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.ok(`${code} copied`);
    } catch {
      toast.info(code);
    }
  };
  return (
    <div>
      <PageTitle title="Coupons" />
      <div className="mb-3 flex gap-1">
        {(["available", "used"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={cn("h-9 rounded-sm px-4 text-[13px] font-semibold", tab === t ? "bg-ink text-surface" : "bg-surface text-ink-2")}>
            {t === "available" ? `Available${q.data ? ` (${q.data.available.length})` : ""}` : `Used${q.data ? ` (${q.data.used.length})` : ""}`}
          </button>
        ))}
      </div>
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : tab === "available" ? (
        q.data?.available.length ? (
          <ul className="grid gap-2 md:grid-cols-2">
            {q.data.available.map((c) => (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <li key={c.id} className="rounded-lg bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[17px] font-semibold text-ok">{couponHeadline(c)}</p>
                    {c.description ? <p className="text-[13px] text-ink-2">{c.description}</p> : null}
                  </div>
                  <button type="button" onClick={() => copy(c.code)} className="flex items-center gap-1 rounded-sm border border-dashed border-ink-3 px-2 py-1 font-mono text-[13px] font-bold" aria-label={`Copy code ${c.code}`}>
                    {c.code} <Icon name="copy" size={14} />
                  </button>
                </div>
                <p className="mt-2 text-[12px] text-ink-3">
                  {[c.minOrderAmount ? `On orders above ₹${Number(c.minOrderAmount)}` : null, c.prepaidOnly ? "Online payment only" : null, c.isFirstOrderOnly ? "First order only" : null, c.autoApply ? "Applied automatically" : null, c.validUntil ? `Valid till ${formatDate(c.validUntil)}` : null]
                    .filter(Boolean)
                    .join(". ")}
                </p>
                {c.terms?.length ? (
                  <ul className="mt-1 list-disc pl-4 text-[12px] text-ink-3">
                    {c.terms.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <div className="rounded-lg bg-surface">
            <EmptyState icon={<Icon name="tag" size={40} />} title="No coupons right now" body="New offers for your account will appear here." />
          </div>
        )
      ) : q.data?.used.length ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <ul className="divide-y divide-line rounded-lg bg-surface px-4">
          {q.data.used.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-mono text-[14px] font-bold">{c.code}</p>
                <p className="text-[12px] text-ink-3">
                  Used {formatDate(c.usedAt)}
                  {c.orderId ? (
                    <>
                      {" "}
                      <Link href={`/account/orders/${c.orderId}`} className="underline">
                        on this order
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
              <span className="text-[14px] font-semibold text-ok">Saved {rupees(c.discountApplied)}</span>
            </li>
          ))}
        </ul>
      ) : (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState title="You have not used a coupon yet" />
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Gift cards ------------------------------- */

const AMOUNTS = [250, 500, 1000, 2000];

/** Buy form, used on /gift-cards (public page) and /account/gift-cards. */
export function BuyGiftCard({ onBought }: { onBought?: () => void }) {
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const prefill = usePrefill();
  const [amount, setAmount] = useState<string>("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ code: string; amount: string } | null>(null);
  const [key, setKey] = useState(() => newIdempotencyKey());
  const n = Number(amount);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && n >= 100 && n <= 10000 && (!phone || /^[6-9]\d{9}$/.test(phone)) && (!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  const buy = async () => {
    if (!token) {
      openLogin("Log in to buy a gift card.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const p = await giftCardApi.buy(
        { amount: n, recipientName: name.trim() || undefined, recipientPhone: phone || undefined, recipientEmail: email.trim() || undefined, message: message.trim() || undefined },
        key,
      );
      const r = await openRazorpay(assertIntent(p.payment, "gift card purchase"), { description: `Kitabwalah gift card ${rupees(n)}`, prefill });
      if (r.status !== "success") {
        setErr((r.status === "failed" ? r.message : takeLastFailure()) ?? "Payment was not completed.");
        return;
      }
      let card: { code: string; amount: string } | null = null;
      try {
        const v = await giftCardApi.verify(r.response);
        if (v.giftCard) card = { code: v.giftCard.fullCode ?? v.giftCard.code, amount: v.giftCard.amount };
      } catch {
        for (let i = 0; i < 6 && !card; i++) {
          await sleep(2500);
          const s = await giftCardApi.purchase(p.purchaseId).catch(() => null);
          if (s?.issued && s.giftCard) card = { code: s.giftCard.code, amount: s.giftCard.amount };
        }
      }
      if (card) {
        setIssued(card);
        setKey(newIdempotencyKey());
        onBought?.();
      } else setErr("We could not confirm the payment yet. The card will appear in your account within a few minutes.");
    } catch (e) {
      setErr(errorMessage(e, "Could not start the purchase."));
    } finally {
      setBusy(false);
    }
  };

  if (issued) {
    return (
      /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
      <div className="rounded-md bg-ok-ground p-4">
        <p className="text-[17px] font-semibold text-ok">Gift card ready: {rupees(issued.amount)}</p>
        <p className="mt-2 font-mono text-[20px] font-bold tracking-widest">{issued.code}</p>
        <p className="mt-1 text-[13px] text-ink-2">Share this code with the person you are gifting. It is also saved under Gift cards in your account.</p>
        <Button variant="secondary" className="mt-3" onClick={() => setIssued(null)}>
          Buy another
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid || !token) void buy();
      }}
    >
      <div>
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Amount</span>
        <div className="flex flex-wrap gap-2">
          {AMOUNTS.map((a) => (
            <button key={a} type="button" onClick={() => setAmount(String(a))} aria-pressed={amount === String(a)} className={cn("h-10 rounded-sm border px-4 text-[14px] font-bold", amount === String(a) ? "border-ink bg-ink text-surface" : "border-line-strong hover:border-ink-3")}>
              ₹{a.toLocaleString("en-IN")}
            </button>
          ))}
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Other amount" aria-label="Other amount" className="h-10 w-36 rounded-md border border-line bg-surface px-3.5 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
        </div>
        <p className="mt-1 text-[12px] text-ink-3">₹100 to ₹10,000</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Recipient name (optional)" name="gc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        <Input label="Recipient mobile (optional)" name="gc-phone" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
      </div>
      <Input label="Recipient email (optional)" name="gc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} maxLength={200} />
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Message (optional)</span>
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 500))} rows={2} className="w-full rounded-md border border-line bg-surface px-3.5 py-2 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
      </label>
      {err ? <p className="text-[13px] text-bad">{err}</p> : null}
      <Button type="submit" size="lg" disabled={!!token && !valid} loading={busy}>
        {token ? (valid ? `Pay ${rupees(n)}` : "Buy gift card") : "Log in to buy"}
      </Button>
    </form>
  );
}

export function RedeemGiftCard({ onRedeemed }: { onRedeemed?: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const norm = code.replace(/[^0-9a-zA-Z]/g, "");
  const go = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await giftCardApi.redeem(code, newIdempotencyKey());
      setMsg({ ok: true, text: r.alreadyRedeemed ? `This card was already added. Wallet balance ${rupees(r.walletBalance)}.` : `${rupees(r.amount)} added to your wallet. Balance ${rupees(r.walletBalance)}.` });
      setCode("");
      onRedeemed?.();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e, "Could not redeem this card.") });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (norm.length >= 6) void go();
      }}
    >
      <div className="flex gap-2">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Gift card code" aria-label="Gift card code" maxLength={48} className="h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3.5 text-[15px] uppercase outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
        <Button type="submit" disabled={norm.length < 6} loading={busy}>
          Redeem
        </Button>
      </div>
      {msg ? <p className={cn("text-[13px]", msg.ok ? "text-ok" : "text-bad")}>{msg.text}</p> : <p className="text-[12px] text-ink-3">The balance goes to your Kitabwalah wallet.</p>}
    </form>
  );
}

export function GiftCards() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["gift-cards"], queryFn: giftCardApi.list });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["gift-cards"] });
    void qc.invalidateQueries({ queryKey: ["wallet"] });
  };
  const statusTone = (s: string) => (s === "active" ? "ok" : s === "redeemed" ? "muted" : "bad");
  return (
    <div className="space-y-3">
      <PageTitle title="Gift cards" />
      <Panel>
        <h2 className="mb-2 text-[17px] font-semibold">Redeem a gift card</h2>
        <RedeemGiftCard onRedeemed={refresh} />
      </Panel>
      <Panel>
        <h2 className="mb-3 text-[17px] font-semibold">Buy a gift card</h2>
        <BuyGiftCard onBought={refresh} />
      </Panel>
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.data && (q.data.purchased.length || q.data.redeemed.length) ? (
        <Panel>
          {(["purchased", "redeemed"] as const).map((k) =>
            q.data[k].length ? (
              <div key={k} className="mb-3 last:mb-0">
                <h2 className="mb-2 text-[17px] font-semibold">{k === "purchased" ? "Cards you bought" : "Cards you redeemed"}</h2>
                <ul className="divide-y divide-line">
                  {q.data[k].map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <p className="font-mono text-[14px] font-bold">{c.code}</p>
                        <p className="text-[12px] text-ink-3">
                          {rupees(c.amount)}
                          {c.recipientName ? ` for ${c.recipientName}` : ""}. Expires {formatDate(c.expiresAt)}
                        </p>
                      </div>
                      <span className="text-right">
                        <Chip tone={statusTone(c.status)}>{c.status === "active" ? "Active" : c.status === "redeemed" ? "Redeemed" : c.status === "expired" ? "Expired" : "Disabled"}</Chip>
                        <span className="block text-[12px] text-ink-3">Balance {rupees(c.balance)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </Panel>
      ) : null}
    </div>
  );
}

/* --------------------------------- Refunds --------------------------------- */

export function Refunds() {
  const q = useQuery({ queryKey: ["refunds"], queryFn: refundsApi.list });
  return (
    <div>
      <PageTitle title="Refunds" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.data?.length ? (
        <ul className="space-y-2">
          {q.data.map((r) => (
            <RefundRow key={`${r.orderSource ?? "k"}-${r.id}`} r={r} onChanged={() => void q.refetch()} />
          ))}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="wallet" size={40} />} title="No refunds" body="Refunds for cancelled orders and returns show up here." />
        </div>
      ) : null}
    </div>
  );
}

function RefundRow({ r, onChanged }: { r: RefundView; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const tone = r.status === "succeeded" ? "ok" : r.status === "awaiting_choice" ? "warn" : r.status === "failed" ? "bad" : "muted";
  const choose = async (m: "wallet" | "razorpay_source") => {
    setBusy(m);
    try {
      await refundsApi.choose(r.id, m, r.orderSource);
      toast.ok("Refund method saved");
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <li className="rounded-lg bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[17px] font-semibold tabular-nums">{rupees(r.amount)}</p>
          <p className="text-[13px] text-ink-3">
            {REFUND_SOURCE[r.source] ?? "Refund"}
            {r.orderNumber ? (
              <>
                {" "}
                for{" "}
                {r.orderId ? (
                  <Link href={`/account/orders/${r.orderId}${r.orderSource === "usedbooks" ? "?source=usedbooks" : ""}`} className="underline">
                    {r.orderNumber}
                  </Link>
                ) : (
                  r.orderNumber
                )}
              </>
            ) : null}
            . {formatDate(r.createdAt)}
          </p>
        </div>
        <Chip tone={tone}>{REFUND_STATUS[r.status] ?? r.status}</Chip>
      </div>
      {r.message ? <p className="mt-2 text-[13px] text-ink-2">{r.message}</p> : null}
      {r.method ? <p className="mt-1 text-[12px] text-ink-3">To {REFUND_METHOD[r.method]}</p> : null}
      {r.awaitingChoice ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => choose("wallet")} loading={busy === "wallet"}>
            Refund to wallet (instant)
          </Button>
          <Button size="sm" variant="secondary" onClick={() => choose("razorpay_source")} loading={busy === "razorpay_source"}>
            Refund to original payment method
          </Button>
          {r.choiceDeadlineAt ? <p className="w-full text-[12px] text-ink-3">Choose by {formatDate(r.choiceDeadlineAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.</p> : null}
        </div>
      ) : null}
    </li>
  );
}
