"use client";
/** Pieces shared by the order list, order detail, success page and tracking. */
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import type { OrderLine, OrderStatus, OrderView } from "@/components/checkout/commerce";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  processing: "Being packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  return_requested: "Return requested",
  returned: "Returned",
};

export function statusTone(s: string): "ok" | "bad" | "warn" | "muted" {
  if (s === "delivered") return "ok";
  if (s === "cancelled" || s === "returned") return "bad";
  if (s === "return_requested" || s === "pending") return "warn";
  return "muted";
}

export function Chip({ tone = "muted", children }: { tone?: "ok" | "bad" | "warn" | "muted"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xs px-2 py-0.5 text-[12px] font-bold",
        tone === "ok" && "bg-ok-ground text-ok",
        tone === "bad" && "bg-bad-ground text-bad",
        tone === "warn" && "bg-warn-ground text-warn",
        tone === "muted" && "bg-info-ground text-info",
      )}
    >
      {children}
    </span>
  );
}

/** The one customer-facing status line: the server's tracking label first. */
export function orderHeadline(o: Pick<OrderView, "status" | "tracking" | "paymentStatus" | "paymentMethod" | "isCod">): string {
  if (o.status === "pending" && !o.isCod && o.paymentStatus !== "paid") return "Payment pending";
  return o.tracking?.label ?? STATUS_LABEL[o.status] ?? o.status;
}

export function LineThumb({ src, size = 56 }: { src?: string | null; size?: number }) {
  return (
    <span className="relative shrink-0 overflow-hidden rounded-sm bg-surface-2 ring-1 ring-line-soft" style={{ width: size * 0.75, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- order snapshots may point at legacy hosts next/image does not allow */}
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-0.5" /> : <Icon name="book" size={20} className="absolute inset-0 m-auto text-ink-4" />}
    </span>
  );
}

export function OrderLines({ items }: { items: OrderLine[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {items.map((l, i) => (
        <li key={l.id ?? i} className="flex items-center gap-3 py-3">
          <LineThumb src={l.productImage} />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[15px] font-semibold text-ink">{l.productName}</p>
            <p className="text-[13px] text-ink-3">
              Qty {l.quantity ?? 1}
              {l.unitPrice ? ` at ${rupees(l.unitPrice)}` : ""}
              {l.status && l.status !== "active" ? `. ${l.status.replace(/_/g, " ")}` : ""}
            </p>
          </div>
          {l.totalPrice ? <span className="text-[15px] font-semibold tabular-nums">{rupees(l.totalPrice)}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ o }: { o: OrderView }) {
  const t = o.totals;
  const rows: [string, string, boolean?][] = [["Item total", rupees(t.subtotal)]];
  if (toNumber(t.discountAmount) > 0) rows.push([o.couponCode ? `Discount (${o.couponCode})` : "Discount", `-${rupees(t.discountAmount)}`, true]);
  rows.push(["Delivery", toNumber(t.shippingAmount) === 0 ? "Free" : rupees(t.shippingAmount), toNumber(t.shippingAmount) === 0]);
  if (toNumber(t.codCharge) > 0) rows.push(["Cash on delivery charge", rupees(t.codCharge)]);
  if (toNumber(t.platformFee) > 0) rows.push(["Platform fee", rupees(t.platformFee)]);
  return (
    <div className="text-[15px]">
      {rows.map(([k, v, ok]) => (
        <div key={k} className="flex justify-between py-1.5">
          <span className="text-ink-2">{k}</span>
          <span className={cn("tabular-nums", ok ? "font-semibold text-ok" : "text-ink")}>{v}</span>
        </div>
      ))}
      <div className="mt-2 flex justify-between border-t border-dashed border-line-strong pt-3 text-[17px] font-semibold">
        <span>Order total</span>
        <span className="font-display text-[20px] font-bold tabular-nums">{rupees(t.total)}</span>
      </div>
      {toNumber(t.walletAmountUsed) > 0 ? (
        <div className="flex justify-between py-1">
          <span className="text-ink-2">Paid from wallet</span>
          <span className="tabular-nums text-ok">-{rupees(t.walletAmountUsed)}</span>
        </div>
      ) : null}
      {o.partialCod ? <p className="mt-2 text-[13px] text-ink-3">{o.partialCod.label}</p> : null}
      {toNumber(t.gstAmount) > 0 ? <p className="mt-1 text-[12px] text-ink-3">Prices include GST of {rupees(t.gstAmount)}.</p> : null}
    </div>
  );
}

export function AddressBlock({ a }: { a: OrderView["shippingAddress"] }) {
  if (!a) return null;
  return (
    <div className="text-[15px] leading-[22px] text-ink-2">
      <p className="font-semibold text-ink">{a.name}</p>
      <p>{[a.addressLine1, a.addressLine2].filter(Boolean).join(", ")}</p>
      <p>
        {a.city}, {a.state} {a.pincode}
      </p>
      {a.phone ? <p>Phone {a.phone}</p> : null}
    </div>
  );
}

export function placedOn(o: Pick<OrderView, "placedAt">) {
  return formatDate(o.placedAt, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** GA4 purchase, once per order per browser. Only for orders that are really placed (COD or paid). */
export function trackPurchaseOnce(o: OrderView, track: (e: string, p: Record<string, unknown>) => void) {
  if (typeof window === "undefined") return;
  const key = `kw-purchase-${o.id}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    /* private mode: track anyway */
  }
  track("purchase", {
    transaction_id: o.orderNumber,
    value: toNumber(o.totals.total),
    tax: toNumber(o.totals.gstAmount),
    shipping: toNumber(o.totals.shippingAmount),
    coupon: o.couponCode ?? undefined,
    payment_type: o.paymentMethod,
    items: o.items.map((l) => ({ item_id: l.productId, item_name: l.productName, quantity: l.quantity, price: toNumber(l.unitPrice) })),
  });
}
