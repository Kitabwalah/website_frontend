"use client";
/** Coupon entry for cart and checkout. The verdict is the quote's
 *  summary.coupon (applied, or refused with the server's message). */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, IconTile, Row, Skeleton, fieldClass } from "./kit";
import { formatDate } from "@/lib/format";
import { couponHeadline, getCoupons, type QuoteResponse } from "./commerce";
import { useCheckout } from "./checkoutState";
import { Sheet } from "./Sheet";

export function CouponBox({ quote, enabled }: { quote: QuoteResponse | null | undefined; enabled: boolean }) {
  const code = useCheckout((s) => s.couponCode);
  const set = useCheckout((s) => s.set);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const verdict = quote?.summary.coupon ?? null;
  const coupons = useQuery({ queryKey: ["coupons"], queryFn: getCoupons, enabled: enabled && open });

  const apply = (c: string) => {
    const v = c.trim().toUpperCase();
    if (!v) return;
    set({ couponCode: v });
    setText("");
    setOpen(false);
  };

  const refused = code && verdict && verdict.code.toUpperCase() === code && !verdict.applied;
  const applied = verdict?.applied ? verdict : null;

  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <section className="overflow-hidden rounded-lg bg-surface">
      {applied ? (
        <div className="flex items-center gap-3 bg-brand-tint-2 px-4 py-3.5">
          <IconTile icon="tag" tint="ok" />
          <p className="min-w-0 flex-1 text-[15px] text-ink">
            <span className="font-semibold">{applied.code}</span> <span className="text-ok">{applied.autoApplied ? "applied automatically" : "applied"}</span>
          </p>
          {!applied.autoApplied || code ? (
            <button type="button" onClick={() => set({ couponCode: null })} className="hit-44 text-[15px] font-semibold text-link hover:underline">
              Remove
            </button>
          ) : null}
        </div>
      ) : null}
      {refused ? (
        <div className="flex items-start gap-3 bg-bad-ground px-4 py-3.5">
          <IconTile icon="info" tint="bad" />
          <p className="min-w-0 flex-1 text-[14px] text-bad">
            <span className="font-semibold">{code}</span>: {verdict?.message ?? "This coupon cannot be applied to this order."}
          </p>
          <button type="button" onClick={() => set({ couponCode: null })} className="hit-44 shrink-0 text-[15px] font-semibold text-link hover:underline">
            Remove
          </button>
        </div>
      ) : null}
      {!enabled ? (
        <Row icon="tag" tint="brand" title="Coupons and offers" subtitle="Choose a delivery address to apply a coupon." />
      ) : (
        <Row icon="tag" tint="brand" title={applied ? "Change coupon" : "Apply a coupon"} subtitle="See offers for your account" onClick={() => setOpen(true)} chevron />
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Coupons and offers">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value.toUpperCase())}
            placeholder="Enter coupon code"
            aria-label="Coupon code"
            maxLength={40}
            className={`${fieldClass} min-w-0 flex-1 uppercase placeholder:normal-case`}
          />
          <Button type="submit" variant="dark" disabled={!text.trim()}>
            Apply
          </Button>
        </form>
        <h3 className="mb-2 mt-6 text-[17px] font-semibold text-ink">Available for you</h3>
        {coupons.isLoading ? (
          <div className="space-y-3">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="h-24 rounded-lg" />
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="h-24 rounded-lg" />
          </div>
        ) : coupons.error ? (
          <p className="text-[14px] text-bad">Could not load coupons. Try again.</p>
        ) : coupons.data?.available.length ? (
          <ul className="space-y-3">
            {coupons.data.available.map((c) => (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <li key={c.id} className="relative overflow-hidden rounded-lg bg-surface-2 p-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-brand">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="inline-flex rounded-xs border border-dashed border-line-strong bg-surface px-2 py-0.5 font-mono text-[14px] font-bold tracking-wide text-ink">{c.code}</p>
                    <p className="mt-1.5 text-[15px] font-semibold text-ok">{couponHeadline(c)}</p>
                  </div>
                  <Button size="sm" onClick={() => apply(c.code)}>
                    Apply
                  </Button>
                </div>
                {c.description ? <p className="mt-1 text-[14px] text-ink-2">{c.description}</p> : null}
                <p className="mt-1 text-[13px] text-ink-3">
                  {[c.minOrderAmount ? `On orders above ₹${Number(c.minOrderAmount)}` : null, c.prepaidOnly ? "Online payment only" : null, c.isFirstOrderOnly ? "First order only" : null, c.validUntil ? `Valid till ${formatDate(c.validUntil)}` : null]
                    .filter(Boolean)
                    .join(". ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-ink-3">No coupons are available for your account right now.</p>
        )}
      </Sheet>
    </section>
  );
}
