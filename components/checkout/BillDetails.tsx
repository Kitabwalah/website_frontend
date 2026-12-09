"use client";
/** Bill details, every figure from POST /orders/quote (GST-inclusive, so GST
 *  is never added on top). Before a quote exists only the server cart subtotal
 *  is shown and the rest says what is missing; nothing is estimated. */
import { rupees, toNumber, cn } from "@/lib/format";
import type { QuoteResponse } from "./commerce";

function Row({ label, value, tone, strong }: { label: React.ReactNode; value: React.ReactNode; tone?: "ok" | "muted"; strong?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-1.5", strong && "pt-3 text-[15px] font-extrabold")}>
      <span className={cn(strong ? "text-ink" : "text-ink-2")}>{label}</span>
      <span className={cn("tabular-nums", tone === "ok" && "font-semibold text-ok", tone === "muted" && "text-ink-3", !tone && !strong && "font-semibold text-ink")}>{value}</span>
    </div>
  );
}

export function BillDetails({
  quote,
  cartSubtotal,
  pendingReason,
  error,
  loading,
  showPayable = false,
}: {
  quote: QuoteResponse | null | undefined;
  /** CartView.subtotal (available lines), shown before a quote. */
  cartSubtotal?: string | null;
  /** Why there is no quote yet ("Add an address to see delivery charges"). */
  pendingReason?: string | null;
  error?: string | null;
  loading?: boolean;
  /** Checkout shows wallet and the amount to pay now. */
  showPayable?: boolean;
}) {
  const s = quote?.summary;
  const prepaid = s?.prepaidOffer?.applied ? toNumber(s.prepaidOffer.discountAmount) : 0;
  const discount = s ? toNumber(s.discountAmount) : 0;
  const coupon = Math.max(0, Math.round((discount - prepaid) * 100) / 100);
  const fee = s ? toNumber(s.deliveryFee) : null;
  const platformFee = s ? toNumber(s.platformFee) : 0;
  const cod = s ? toNumber(s.codCharge) : 0;
  const walletApplied = s ? toNumber(s.wallet?.applied) : 0;
  const partial = quote?.payment?.partialCod;

  return (
    <section className={cn("rounded-sm bg-surface p-4", loading && "opacity-70 transition-opacity")} aria-busy={loading || undefined}>
      <h2 className="mb-1 text-[15px] font-extrabold">Bill details</h2>
      {error ? <p className="my-2 rounded-sm bg-bad-ground px-3 py-2 text-[13px] text-bad">{error}</p> : null}
      <Row label="Item total" value={s ? rupees(s.itemsSubtotal) : cartSubtotal != null ? rupees(cartSubtotal) : "..."} />
      <Row
        label="Delivery fee"
        value={fee === null ? pendingReason ?? "Calculated at checkout" : fee === 0 ? "Free" : rupees(fee)}
        tone={fee === null ? "muted" : fee === 0 ? "ok" : undefined}
      />
      {coupon > 0 ? <Row label={s?.coupon?.autoApplied ? `Offer ${s.coupon.code}` : `Coupon${s?.coupon?.code ? ` ${s.coupon.code}` : ""}`} value={`-${rupees(coupon)}`} tone="ok" /> : null}
      {prepaid > 0 ? <Row label={`Prepaid offer${s?.prepaidOffer?.percent ? ` (${Number(s.prepaidOffer.percent)}%)` : ""}`} value={`-${rupees(prepaid)}`} tone="ok" /> : null}
      {platformFee > 0 ? <Row label="Platform fee" value={rupees(platformFee)} /> : null}
      {cod > 0 ? <Row label="Cash on delivery charge" value={rupees(cod)} /> : null}
      <div className="mt-1 border-t border-line">
        <Row label="Grand total" value={s ? rupees(s.total) : loading ? "..." : pendingReason ?? "..."} strong />
      </div>
      {showPayable && s && walletApplied > 0 ? <Row label="Paid from wallet" value={`-${rupees(walletApplied)}`} tone="ok" /> : null}
      {showPayable && s && partial ? (
        <div className="mt-2 rounded-sm bg-surface-2 px-3 py-2 text-[13px]">
          <Row label="Pay now online (advance)" value={rupees(partial.advance)} />
          <Row label="Pay on delivery" value={rupees(partial.dueOnDelivery)} />
        </div>
      ) : showPayable && s && walletApplied > 0 ? (
        <Row label="To pay" value={rupees(quote?.payment.amountToCollect ?? s.payable)} strong />
      ) : null}
      {s?.coupon?.applied && s.coupon.note ? <p className="mt-2 text-[12px] text-ink-3">{s.coupon.note}</p> : null}
      {s?.prepaidOffer && !s.prepaidOffer.applied && s.prepaidOffer.message && toNumber(s.prepaidOffer.potentialDiscount) > 0 ? (
        <p className="mt-2 text-[12px] font-semibold text-ok">{s.prepaidOffer.message}</p>
      ) : null}
      {s?.orders && s.orders.length > 1 ? (
        <p className="mt-2 text-[12px] text-ink-3">This checkout creates {s.orders.length} orders: new books and used books are billed separately.</p>
      ) : null}
    </section>
  );
}

/** "You save ₹X": MRP vs price on the server cart lines plus the quote's discounts. */
export function savingsOf(quote: QuoteResponse | null | undefined, mrpSavings: number): number {
  const d = quote?.summary ? toNumber(quote.summary.discountAmount) : 0;
  return Math.round((mrpSavings + d) * 100) / 100;
}
