"use client";
import { asset } from "@/lib/assets";
/**
 * Gift cards, as in the app (screens/GiftCard/*):
 * - GiftCardBuy: /gift-cards. Amount, recipient, review, Razorpay, then the
 *   issued gift card code and claim code (POST /gift-cards → /gift-cards/verify,
 *   polling GET /gift-cards/purchase/:id if verify cannot answer).
 * - RedeemForm: POST /gift-cards/redeem, the balance goes to the wallet.
 * - MyGiftCards: /account/gift-cards. GET /gift-cards { purchased, redeemed }.
 */
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn, formatDate, rupees } from "@/lib/format";
import { assertIntent, newIdempotencyKey, openRazorpay, takeLastFailure } from "@/lib/payments";
import { Badge, Button, ButtonLink, EmptyState, Input, Line, Textarea, fieldClass } from "@/components/checkout/kit";
import { Sheet } from "@/components/checkout/Sheet";
import { Segmented } from "@/components/ui/Segmented";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { Lottie } from "@/components/motion/Lottie";
import { ErrorPanel, ListSkeleton } from "@/components/account/AccountShell";
import { giftCardApi, type GiftCardView } from "@/components/account/accountApi";
import { ART, Art, PageBand } from "./art";
import s from "./profile.module.css";

const PRESETS = [500, 1000, 2000, 5000];
const MIN = 100;
const MAX = 10000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PHONE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Groups a code in fours for reading: ABCD EFGH IJKL MNOP. Masked codes are shown as given. */
function groupCode(c: string) {
  return /^[0-9A-Z]+$/i.test(c) ? c.replace(/(.{4})(?=.)/g, "$1 ") : c;
}

async function copyText(v: string, what: string) {
  try {
    await navigator.clipboard.writeText(v);
    toast.ok(`${what} copied`);
  } catch {
    toast.info(v);
  }
}

/* ------------------------------- Card preview ------------------------------- */

export function GiftCardArt({ amount, className }: { amount?: number | string | null; className?: string }) {
  const n = Number(amount);
  return (
    <div className={cn(s.giftCard, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ART.giftCard.src} alt="" width={ART.giftCard.w} height={ART.giftCard.h} draggable={false} />
      {n > 0 ? <span className={s.giftAmount}>{rupees(n)}</span> : null}
    </div>
  );
}

/* --------------------------------- Buy flow --------------------------------- */

type Issued = { code: string; claimCode: string | null; amount: string; expiresAt: string | null; full: boolean };

export function GiftCardBuy() {
  const hydrated = useHydrated();
  const token = useAuth((st) => st.token);
  const user = useAuth((st) => st.user);
  const openLogin = useAuth((st) => st.openLogin);
  const qc = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [key, setKey] = useState(() => newIdempotencyKey());
  const [redeem, setRedeem] = useState(false);
  const signedIn = hydrated && !!token;

  const n = Number(amount);
  const amountOk = /^\d+(\.\d{1,2})?$/.test(amount) && n >= MIN && n <= MAX;
  const phoneOk = !phone || PHONE.test(phone);
  const emailOk = !email || EMAIL.test(email);

  const pay = async () => {
    if (!signedIn) {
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
      const r = await openRazorpay(assertIntent(p.payment, "gift card purchase"), {
        description: `Kitabwalah gift card ${rupees(n)}`,
        prefill: { name: (user?.displayName as string) ?? user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null },
      });
      if (r.status !== "success") {
        setErr((r.status === "failed" ? r.message : takeLastFailure()) ?? "Payment was not completed. No money was taken.");
        return;
      }
      let card: Issued | null = null;
      try {
        const v = await giftCardApi.verify(r.response);
        if (v.giftCard) {
          const full = !!v.giftCard.fullCode;
          card = { code: v.giftCard.fullCode ?? v.giftCard.code, claimCode: v.giftCard.fullClaimCode ?? v.giftCard.claimCode ?? null, amount: v.giftCard.amount, expiresAt: v.giftCard.expiresAt ?? null, full };
        }
      } catch {
        /* poll below */
      }
      for (let i = 0; i < 6 && !card; i++) {
        await sleep(2500);
        const st = await giftCardApi.purchase(p.purchaseId).catch(() => null);
        if (st?.issued && st.giftCard) card = { code: st.giftCard.code, claimCode: st.giftCard.claimCode ?? null, amount: st.giftCard.amount, expiresAt: st.giftCard.expiresAt ?? null, full: false };
      }
      if (card) {
        setIssued(card);
        setKey(newIdempotencyKey());
        void qc.invalidateQueries({ queryKey: ["gift-cards"] });
      } else setErr("Payment received. Your gift card will show in Gift card history in a few minutes.");
    } catch (e) {
      setErr(errorMessage(e, "Could not start the purchase."));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setIssued(null);
    setStep(1);
    setAmount("");
    setName("");
    setPhone("");
    setEmail("");
    setMessage("");
    setErr(null);
  };

  if (issued) return <GiftIssued card={issued} recipient={name.trim() || email.trim() || (phone ? `+91 ${phone}` : "")} message={message.trim()} onAgain={reset} />;

  return (
    <div className="space-y-5">
      <PageBand
        title="Kitabwalah gift cards"
        sub={`Send ${rupees(MIN)} to ${rupees(MAX)} to anyone. They add it to their Kitabwalah wallet and spend it on books.`}
        art={<Art {...ART.giftHero} height={150} priority className={s["r-lg"]} />}
        tone="brand"
        action={
          <button type="button" onClick={() => (signedIn ? setRedeem(true) : openLogin("Log in to redeem your gift card."))} className="inline-flex h-10 items-center gap-2 text-[15px] font-semibold text-link hover:underline">
            <Icon name="gift" size={18} /> Have a gift card? Redeem it
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section className={cn(s.card, "p-5 sm:p-6")}>
          {step > 1 ? (
            <button type="button" onClick={() => setStep((st) => (st === 3 ? 2 : 1))} className="-ml-1 mb-2 inline-flex h-9 items-center gap-0.5 text-[15px] text-link">
              <Icon name="chevronLeft" size={20} strokeWidth={2.25} /> Back
            </button>
          ) : null}

          {step === 1 ? (
            <>
              <h2 className="text-[22px] font-bold text-ink">Choose an amount</h2>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PRESETS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={amount === String(a)}
                    onClick={() => setAmount(String(a))}
                    className={cn("press h-16 border-[1.5px] text-[20px] font-bold tabular-nums transition-colors", s["r-md"], amount === String(a) ? "border-ink bg-brand-tint" : "border-line bg-surface hover:border-line-strong")}
                  >
                    ₹{a.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
              <label className="mt-3 block">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Or enter an amount</span>
                <span className="relative block sm:max-w-[260px]">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-ink-3">₹</span>
                  <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))} placeholder={`${MIN} to ${MAX}`} className={cn(fieldClass, "h-[52px] pl-8 text-[17px] font-semibold tabular-nums")} />
                </span>
              </label>
              {amount && !amountOk ? <p className="mt-1.5 text-[13px] text-bad">Pick an amount from {rupees(MIN)} to {rupees(MAX)}.</p> : null}
              <Button size="lg" className="mt-5 w-full sm:w-auto sm:min-w-[220px]" disabled={!amountOk} onClick={() => setStep(2)}>
                Continue
              </Button>
            </>
          ) : step === 2 ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (phoneOk && emailOk) setStep(3);
              }}
            >
              <h2 className="text-[22px] font-bold text-ink">Who is it for?</h2>
              <p className="text-[14px] text-ink-3">All optional. You get the code either way and can send it yourself.</p>
              <Input label="Their name" name="gc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Enter their name" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Their mobile" name="gc-phone" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} error={phone && !phoneOk ? "Enter a 10-digit mobile number" : null} />
                <Input label="Their email" name="gc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} maxLength={200} error={email && !emailOk ? "Enter a valid email" : null} />
              </div>
              <Textarea label="Message" rows={3} value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} placeholder="Happy birthday. Buy yourself some good books." />
              <Button type="submit" size="lg" className="w-full sm:w-auto sm:min-w-[220px]" disabled={!phoneOk || !emailOk}>
                Review
              </Button>
            </form>
          ) : (
            <>
              <h2 className="text-[22px] font-bold text-ink">Check the details</h2>
              <div className="mt-3 divide-y divide-line-soft">
                <Line label="Amount" value={rupees(n)} />
                <Line label="To" value={name.trim() || "Not added"} tone={name.trim() ? undefined : "muted"} />
                {phone ? <Line label="Mobile" value={`+91 ${phone}`} /> : null}
                {email ? <Line label="Email" value={email} /> : null}
                <Line label="Valid for" value="1 year from today" tone="muted" />
              </div>
              {message.trim() ? <p className={cn("mt-3 p-3 text-[15px] italic text-ink-2", s.codeBox)}>“{message.trim()}”</p> : null}
              {err ? <p className="mt-3 text-[14px] text-bad">{err}</p> : null}
              <Button size="lg" glow className="mt-5 w-full sm:w-auto sm:min-w-[240px]" loading={busy} onClick={pay}>
                {signedIn ? `Pay ${rupees(n)}` : "Log in to pay"}
              </Button>
            </>
          )}
        </section>

        <aside className={cn(s.card, "p-5 lg:sticky lg:top-[132px]")} aria-label="Preview">
          <GiftCardArt amount={amountOk ? n : null} className="mx-auto" />
          <div className="mt-4 space-y-1 text-center">
            <p className="text-[17px] font-bold text-ink">{amountOk ? `${rupees(n)} gift card` : "Your gift card"}</p>
            {name.trim() ? <p className="text-[14px] text-ink-2">For {name.trim()}</p> : null}
            {message.trim() ? <p className="text-[14px] italic text-ink-3">“{message.trim().slice(0, 120)}”</p> : null}
          </div>
          <ul className="mt-4 space-y-2 border-t border-line-soft pt-4 text-[13px] text-ink-2">
            <li className="flex gap-2">
              <Icon name="wallet" size={16} className="mt-0.5 shrink-0 text-ink-3" /> Goes into their Kitabwalah wallet when they redeem it.
            </li>
            <li className="flex gap-2">
              <Icon name="clock" size={16} className="mt-0.5 shrink-0 text-ink-3" /> Valid for one year.
            </li>
          </ul>
        </aside>
      </div>

      {redeem ? <RedeemSheet onClose={() => setRedeem(false)} /> : null}
    </div>
  );
}

function GiftIssued({ card, recipient, message, onAgain }: { card: Issued; recipient: string; message: string; onAgain: () => void }) {
  const share = async () => {
    const text = `Here is a Kitabwalah gift card worth ${rupees(card.amount)}. Gift card code: ${card.code}${card.claimCode ? `, claim code: ${card.claimCode}` : ""}. Redeem it at kitabwalah.com/gift-cards.`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Kitabwalah gift card", text });
        return;
      } catch {
        return;
      }
    }
    void copyText(text, "Gift card details");
  };
  return (
    <div className={cn(s.cardXl, "mx-auto max-w-xl px-5 py-8 text-center sm:px-8")}>
      <Lottie src={asset("/illustrations/lottie/green-tick.json")} className="mx-auto h-[96px] w-[96px]" label="Gift card ready" />
      <h1 className="mt-2 text-[28px] font-bold text-ink">Gift card ready</h1>
      <p className="mt-1 text-[15px] text-ink-2">
        Your {rupees(card.amount)} Kitabwalah gift card is issued{recipient ? `. Share the code with ${recipient}.` : "."}
      </p>
      <GiftCardArt amount={card.amount} className="mx-auto mt-5" />
      <div className={cn("mt-5 space-y-3 p-4 text-left", s.codeBox)}>
        <CodeLine label="Gift card code" code={card.code} canCopy={card.full} />
        {card.claimCode ? <CodeLine label="Claim code" code={card.claimCode} canCopy={card.full} /> : null}
        <p className="text-[13px] text-ink-3">
          {card.full ? "Save these now. For your safety we show them in full only once." : "Your payment went through in the background, so we cannot show the full code here. Contact support and we will send it to you."}
          {card.expiresAt ? ` Valid till ${formatDate(card.expiresAt)}.` : ""}
        </p>
      </div>
      {message ? <p className="mt-4 text-[15px] italic text-ink-2">“{message}”</p> : null}
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        {card.full ? (
          <Button size="lg" onClick={share}>
            <Icon name="share" size={18} /> Share gift card
          </Button>
        ) : (
          <ButtonLink href="/support" size="lg">
            Contact support
          </ButtonLink>
        )}
        <Button size="lg" variant="secondary" onClick={onAgain}>
          Buy another
        </Button>
      </div>
      <Link href="/account/gift-cards" className="mt-4 inline-block text-[15px] font-semibold text-link hover:underline">
        Gift card history
      </Link>
    </div>
  );
}

function CodeLine({ label, code, canCopy }: { label: string; code: string; canCopy: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-ink-3">{label}</p>
        <p className={cn("break-all text-[18px] text-ink", s.code)}>{groupCode(code)}</p>
      </div>
      {canCopy ? (
        <Button size="sm" variant="secondary" onClick={() => copyText(code, label)} aria-label={`Copy ${label.toLowerCase()}`}>
          <Icon name="copy" size={16} /> Copy
        </Button>
      ) : null}
    </div>
  );
}

/* ---------------------------------- Redeem ---------------------------------- */

export function RedeemForm({ onDone }: { onDone?: (r: { amount: string; walletBalance: string }) => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ amount: string; walletBalance: string; already: boolean } | null>(null);
  const [key] = useState(() => newIdempotencyKey());
  const norm = code.replace(/[^0-9a-zA-Z]/g, "").toUpperCase();

  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await giftCardApi.redeem(norm, key);
      setDone({ amount: r.amount, walletBalance: r.walletBalance, already: r.alreadyRedeemed });
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      void qc.invalidateQueries({ queryKey: ["gift-cards"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
      onDone?.(r);
    } catch (e) {
      setErr(errorMessage(e, "Could not redeem this card. Check the code and try again."));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="text-center">
        <Lottie src={asset("/illustrations/lottie/green-tick.json")} className="mx-auto h-[88px] w-[88px]" label="Redeemed" />
        <p className="mt-2 text-[20px] font-bold text-ink">{done.already ? "Already added" : `${rupees(done.amount)} added`}</p>
        <p className="mt-1 text-[15px] text-ink-2">Wallet balance is now {rupees(done.walletBalance)}.</p>
        <ButtonLink href="/account/wallet" variant="secondary" className="mt-4">
          Open wallet
        </ButtonLink>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (norm.length >= 6) void go();
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Gift card code or claim code</span>
        <input
          value={groupCode(norm)}
          onChange={(e) => setCode(e.target.value)}
          placeholder="XXXX XXXX XXXX XXXX"
          maxLength={60}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className={cn(fieldClass, "h-[52px] text-[17px] uppercase", s.code)}
          autoFocus
        />
      </label>
      {err ? <p className="text-[14px] text-bad">{err}</p> : <p className="text-[13px] text-ink-3">The full amount goes into your Kitabwalah wallet.</p>}
      <Button type="submit" size="lg" className="w-full" disabled={norm.length < 6} loading={busy}>
        Redeem
      </Button>
    </form>
  );
}

export function RedeemSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="Redeem a gift card">
      <div className="mb-4 flex justify-center">
        <GiftCardArt className="max-w-[220px]" />
      </div>
      <RedeemForm />
    </Sheet>
  );
}

/* -------------------------------- My gift cards ------------------------------- */

const STATUS: Record<GiftCardView["status"], { label: string; tone: "ok" | "slate" | "bad" | "warn" }> = {
  active: { label: "Active", tone: "ok" },
  redeemed: { label: "Redeemed", tone: "slate" },
  expired: { label: "Expired", tone: "warn" },
  disabled: { label: "Disabled", tone: "bad" },
};

export function MyGiftCards() {
  const q = useQuery({ queryKey: ["gift-cards"], queryFn: giftCardApi.list });
  const [tab, setTab] = useState<"purchased" | "redeemed">("purchased");
  const [redeem, setRedeem] = useState(false);
  const list = q.data?.[tab] ?? [];
  const nothing = q.data && !q.data.purchased.length && !q.data.redeemed.length;

  return (
    <div className="space-y-5">
      <PageBand
        title="Gift card history"
        sub="Cards you sent and cards you added to your wallet."
        art={<Art {...ART.giftHero} height={140} className={s["r-lg"]} />}
        tone="brand"
        action={
          <>
            <Button onClick={() => setRedeem(true)}>
              <Icon name="gift" size={18} /> Redeem a card
            </Button>
            <ButtonLink href="/gift-cards" variant="outline">
              Buy a gift card
            </ButtonLink>
          </>
        }
      />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton rows={3} />
      ) : nothing ? (
        <div className={s.cardXl}>
          <EmptyState
            art={<Art {...ART.noGiftCards} height={150} className="mb-5" />}
            title="No gift card history yet"
            body="Gift cards you send or redeem will show up here."
            action={
              <ButtonLink href="/gift-cards" size="lg">
                Buy a gift card
              </ButtonLink>
            }
          />
        </div>
      ) : q.data ? (
        <>
          <Segmented
            label="Gift cards"
            value={tab}
            onChange={setTab}
            options={[
              { value: "purchased", label: `Sent (${q.data.purchased.length})` },
              { value: "redeemed", label: `Added to wallet (${q.data.redeemed.length})` },
            ]}
            className="sm:max-w-md"
          />
          {list.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {list.map((c) => (
                <li key={c.id} className={cn(s.card, "flex gap-4 p-4")}>
                  <GiftCardArt className="!w-[112px] shrink-0 self-start" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[20px] font-bold tabular-nums text-ink">{rupees(c.amount)}</p>
                      <Badge tone={STATUS[c.status]?.tone ?? "slate"}>{STATUS[c.status]?.label ?? c.status}</Badge>
                    </div>
                    <p className={cn("mt-0.5 truncate text-[14px] text-ink-2", s.code)}>{c.code}</p>
                    <p className="mt-1 text-[13px] text-ink-3">
                      {tab === "purchased"
                        ? `${c.recipientName ? `For ${c.recipientName}. ` : ""}Bought ${formatDate(c.issuedAt)}.`
                        : `Added to wallet ${formatDate(c.redeemedAt ?? c.issuedAt)}.`}
                    </p>
                    {tab === "purchased" && c.status === "active" ? (
                      <p className="text-[13px] text-ink-3">
                        Balance {rupees(c.balance)}. Valid till {formatDate(c.expiresAt)}.
                      </p>
                    ) : null}
                    {c.message ? <p className="mt-1 line-clamp-2 text-[13px] italic text-ink-3">“{c.message}”</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className={s.cardXl}>
              <EmptyState
                art={<Art {...ART.noGiftCards} height={120} className="mb-5" />}
                title={tab === "purchased" ? "You have not sent a gift card yet" : "You have not redeemed a gift card yet"}
                action={
                  tab === "purchased" ? (
                    <ButtonLink href="/gift-cards">Buy a gift card</ButtonLink>
                  ) : (
                    <Button onClick={() => setRedeem(true)}>Redeem a card</Button>
                  )
                }
              />
            </div>
          )}
        </>
      ) : null}
      {redeem ? <RedeemSheet onClose={() => setRedeem(false)} /> : null}
    </div>
  );
}
