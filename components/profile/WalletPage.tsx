"use client";
import { asset } from "@/lib/assets";
/**
 * /account/wallet (app WalletScreen): balance with a rolling number, top-up
 * through Razorpay (POST /users/wallet/topup → verify, polling
 * GET /users/wallet/topup/:id as a fallback), and the ledger from
 * GET /users/wallet with a credit/debit filter and pages of 20.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate, rupees } from "@/lib/format";
import { assertIntent, openRazorpay, takeLastFailure } from "@/lib/payments";
import { Button, EmptyState, IconTile, fieldClass } from "@/components/checkout/kit";
import { Segmented } from "@/components/ui/Segmented";
import { Icon, type IconName } from "@/components/ui/Icon";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { Lottie } from "@/components/motion/Lottie";
import { ErrorPanel, ListSkeleton } from "@/components/account/AccountShell";
import { TXN_LABEL, walletApi, type WalletTxn } from "@/components/account/accountApi";
import { WalletArt } from "./art";
import s from "./profile.module.css";

const PRESETS = [100, 200, 500, 1000];
const MIN = 10;
const MAX = 50000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Filter = "all" | "credit" | "debit";

function txnLabel(t: WalletTxn) {
  if (t.description) return t.description;
  if (t.source === "referral_reward" && t.type === "debit") return "Referral reward reversed";
  return TXN_LABEL[t.source ?? ""] ?? (t.type === "credit" ? "Wallet credit" : "Wallet debit");
}

function txnIcon(t: WalletTxn): IconName {
  switch (t.source) {
    case "order_payment":
      return "bag";
    case "order_refund":
      return "return";
    case "referral_reward":
      return "share";
    case "top_up":
      return "plus";
    case "gift_card":
    case "gift_card_redemption":
      return "gift";
    default:
      return t.type === "credit" ? "plus" : "minus";
  }
}

export function WalletPage() {
  const qc = useQueryClient();
  const user = useAuth((st) => st.user);
  const [filter, setFilter] = useState<Filter>("all");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [celebrate, setCelebrate] = useState(0);

  const q = useInfiniteQuery({
    queryKey: ["wallet", filter],
    queryFn: ({ pageParam }) => walletApi.get({ page: pageParam, limit: 20, type: filter === "all" ? undefined : filter }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page < l.totalPages ? l.page + 1 : undefined),
  });
  const first = q.data?.pages[0];
  const balance = first ? Number(first.balance) : null;
  const txns = useMemo(() => q.data?.pages.flatMap((p) => p.transactions) ?? [], [q.data]);
  const total = first?.total ?? 0;

  const months = useMemo(() => {
    const out: { key: string; label: string; rows: WalletTxn[] }[] = [];
    for (const t of txns) {
      const d = new Date(t.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      let g = out.find((x) => x.key === key);
      if (!g) {
        g = { key, label: formatDate(t.createdAt, { month: "long", year: "numeric" }), rows: [] };
        out.push(g);
      }
      g.rows.push(t);
    }
    return out;
  }, [txns]);

  const n = Number(amount);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && n >= MIN && n <= MAX;
  const tooHigh = n > MAX;

  const topup = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const { topupId, intent } = await walletApi.topup(n);
      const r = await openRazorpay(assertIntent(intent, "top-up"), {
        description: "Add money to Kitabwalah wallet",
        prefill: { name: (user?.displayName as string) ?? user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null },
      });
      if (r.status !== "success") {
        setMsg({ ok: false, text: (r.status === "failed" ? r.message : takeLastFailure()) ?? "Payment was not completed. No money was taken." });
        return;
      }
      let credited = false;
      try {
        const v = await walletApi.verify(r.response);
        credited = v.credited || v.alreadyCredited;
      } catch {
        /* fall through to polling */
      }
      for (let i = 0; i < 6 && !credited; i++) {
        await sleep(2500);
        credited = (await walletApi.status(topupId).catch(() => null))?.credited ?? false;
      }
      if (credited) {
        setMsg({ ok: true, text: `${rupees(n)} added to your wallet.` });
        setAmount("");
        setCelebrate((c) => c + 1);
      } else setMsg({ ok: false, text: "Payment received. Your balance will update in a few minutes." });
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e, "Could not start the top-up.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="sr-only">Wallet</h1>
      {/* Balance */}
      <section className={cn(s.walletHero, "flex items-center gap-4 p-5 sm:p-7")}>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink/70">Kitabwalah wallet</p>
          <p className="mt-1 text-[40px] font-extrabold leading-[46px] tracking-[-0.02em] sm:text-[52px] sm:leading-[58px]">
            {balance != null ? <NumberRoll value={balance} format={(v) => rupees(v)} /> : q.isLoading ? <span className="skeleton inline-block h-12 w-40 rounded-xs" /> : "..."}
          </p>
          <p className="mt-2 max-w-[40ch] text-[14px] text-ink/70">Pay for orders with it at checkout. Refunds to your wallet land here at once.</p>
        </div>
        <div className="relative shrink-0">
          {celebrate ? (
            <Lottie key={celebrate} src={asset("/illustrations/lottie/green-tick.json")} className="h-[120px] w-[120px]" label="Money added" />
          ) : (
            <WalletArt className="h-[96px] w-auto sm:h-[128px]" />
          )}
        </div>
      </section>

      {/* Add money */}
      <section className={cn(s.card, "p-5")}>
        <h2 className="text-[20px] font-bold text-ink">Add money</h2>
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void topup();
          }}
        >
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
            {PRESETS.map((a) => (
              <button key={a} type="button" aria-pressed={amount === String(a)} onClick={() => setAmount(String(a))} className={cn(s.amountChip, "bg-surface-3")}>
                +₹{a.toLocaleString("en-IN")}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block sm:w-60">
              <span className="sr-only">Amount in rupees</span>
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-ink-3">₹</span>
              <input
                inputMode="decimal"
                name="amount"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))}
                className={cn(fieldClass, "h-[52px] pl-8 text-[17px] font-semibold tabular-nums")}
              />
            </label>
            <Button type="submit" size="lg" glow disabled={!valid} loading={busy} className="sm:min-w-[200px]">
              {valid ? `Add ${rupees(n)}` : "Add money"}
            </Button>
          </div>
          <p className={cn("text-[13px]", tooHigh ? "text-bad" : "text-ink-3")}>
            {tooHigh ? `You can add up to ${rupees(MAX)} at a time.` : `From ${rupees(MIN)} to ${rupees(MAX)}. Paid securely through Razorpay.`}
          </p>
          {msg ? (
            <p className={cn("flex items-center gap-2 text-[14px] font-semibold", msg.ok ? "text-ok" : "text-bad")} role="status">
              <Icon name={msg.ok ? "check" : "info"} size={16} /> {msg.text}
            </p>
          ) : null}
        </form>
      </section>

      {/* Ledger */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <h2 className="text-[20px] font-bold text-ink">Transactions</h2>
          <Segmented
            label="Show"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "credit", label: "Money in" },
              { value: "debit", label: "Money out" },
            ]}
          />
        </div>
        {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
        {q.isLoading ? (
          <ListSkeleton rows={3} />
        ) : txns.length ? (
          <div className="space-y-4">
            {months.map((m) => (
              <div key={m.key}>
                <h3 className="mb-1.5 px-1 text-[13px] font-semibold text-ink-3">{m.label}</h3>
                <ul className={cn("overflow-hidden", s.card)}>
                  {m.rows.map((t) => (
                    <li key={t.id} className="relative flex items-center gap-3 px-4 py-3 [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-[60px] [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line-soft">
                      <IconTile icon={txnIcon(t)} tint={t.type === "credit" ? "ok" : "slate"} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-ink">{txnLabel(t)}</p>
                        <p className="text-[13px] text-ink-3">
                          {formatDate(t.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                          {t.orderId ? (
                            <>
                              <Link href={`/account/orders/${t.orderId}`} className="ml-2 font-semibold text-link hover:underline">
                                View order
                              </Link>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <span className="text-right">
                        <span className={cn("block text-[15px] font-bold tabular-nums", t.type === "credit" ? "text-ok" : "text-ink")}>
                          {t.type === "credit" ? "+" : "−"}
                          {rupees(t.amount)}
                        </span>
                        {t.balanceAfter ? <span className="block text-[12px] tabular-nums text-ink-3">Balance {rupees(t.balanceAfter)}</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex flex-col items-center gap-2 pt-1">
              <p className="text-[13px] text-ink-3">
                Showing {txns.length} of {total}
              </p>
              {q.hasNextPage ? (
                <Button variant="secondary" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
                  Show more
                </Button>
              ) : null}
            </div>
          </div>
        ) : !q.error ? (
          <div className={s.cardXl}>
            <EmptyState
              art={<WalletArt className="mb-5" />}
              title={filter === "all" ? "No transactions yet" : filter === "credit" ? "No money in yet" : "No money out yet"}
              body={filter === "all" ? "Top-ups, refunds, gift cards and referral rewards will show up here." : undefined}
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}
