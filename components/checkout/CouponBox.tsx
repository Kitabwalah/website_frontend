"use client";
/** Coupon entry for cart and checkout. The verdict is the quote's
 *  summary.coupon (applied, or refused with the server's message). */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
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
    <section className="rounded-sm bg-surface p-4">
      <div className="flex items-center gap-2">
        <Icon name="tag" size={18} className="text-ink-2" />
        <h2 className="text-[15px] font-extrabold">Coupons and offers</h2>
      </div>
      {applied ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-sm bg-ok-ground px-3 py-2">
          <p className="text-[13px] text-ok">
            <span className="font-bold">{applied.code}</span> {applied.autoApplied ? "applied automatically" : "applied"}
          </p>
          {!applied.autoApplied || code ? (
            <button type="button" onClick={() => set({ couponCode: null })} className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">
              Remove
            </button>
          ) : null}
        </div>
      ) : null}
      {refused ? (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-sm bg-bad-ground px-3 py-2">
          <p className="text-[13px] text-bad">
            <span className="font-bold">{code}</span>: {verdict?.message ?? "This coupon cannot be applied to this order."}
          </p>
          <button type="button" onClick={() => set({ couponCode: null })} className="shrink-0 text-[13px] font-semibold text-ink-2 underline underline-offset-2">
            Remove
          </button>
        </div>
      ) : null}
      {!enabled ? (
        <p className="mt-2 text-[13px] text-ink-3">Choose a delivery address to apply a coupon.</p>
      ) : (
        <>
          <form
            className="mt-3 flex gap-2"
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
              className="h-10 min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-3 text-[14px] uppercase outline-none placeholder:normal-case focus:border-ink-2"
            />
            <Button type="submit" variant="secondary" disabled={!text.trim()}>
              Apply
            </Button>
          </form>
          <button type="button" onClick={() => setOpen(true)} className="mt-2 text-[13px] font-semibold text-ink-2 underline underline-offset-2">
            See available coupons
          </button>
        </>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Available coupons">
        {coupons.isLoading ? (
          <div className="space-y-2">
            <div className="skeleton h-20 rounded-sm" />
            <div className="skeleton h-20 rounded-sm" />
          </div>
        ) : coupons.error ? (
          <p className="text-[13px] text-bad">Could not load coupons. Try again.</p>
        ) : coupons.data?.available.length ? (
          <ul className="space-y-2">
            {coupons.data.available.map((c) => (
              <li key={c.id} className="rounded-sm border border-line p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[14px] font-bold tracking-wide text-ink">{c.code}</p>
                    <p className="text-[13px] font-semibold text-ok">{couponHeadline(c)}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => apply(c.code)}>
                    Apply
                  </Button>
                </div>
                {c.description ? <p className="mt-1 text-[13px] text-ink-2">{c.description}</p> : null}
                <p className="mt-1 text-[12px] text-ink-3">
                  {[c.minOrderAmount ? `On orders above ₹${Number(c.minOrderAmount)}` : null, c.prepaidOnly ? "Online payment only" : null, c.isFirstOrderOnly ? "First order only" : null, c.validUntil ? `Valid till ${formatDate(c.validUntil)}` : null]
                    .filter(Boolean)
                    .join(". ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-3">No coupons are available for your account right now.</p>
        )}
      </Sheet>
    </section>
  );
}
