"use client";
/** /account/orders/[id]: status + tracking stage, shipments (courier,
 *  tracking link, delivery OTP, event timeline), items with return requests,
 *  invoice PDF, cancel before shipment, pay / pay online instead, reorder. */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { payForOrder } from "@/lib/payments";
import { Button, kitStyles } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { Sheet } from "@/components/checkout/Sheet";
import { CANCELLABLE, downloadPdf, getShipments, ordersApi, type OrderLine, type OrderView, type Shipment } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, Panel } from "./AccountShell";
import { AddressBlock, Chip, LineThumb, OrderTotals, orderHeadline, placedOn, statusTone } from "./orderBits";
import { RETURN_REASONS, returnsApi, uploadImage, type ReturnReason } from "./accountApi";

const STEPS = ["Placed", "Confirmed", "Packed", "Shipped", "In transit", "Out for delivery", "Delivered"];
const RETURN_WINDOW_DAYS = 7;

export function OrderDetail({ id }: { id: string }) {
  const params = useSearchParams();
  const source = params.get("source") === "usedbooks" ? "usedbooks" : undefined;
  const q = useQuery({ queryKey: ["order", id, source], queryFn: () => ordersApi.get(id, source) });
  const o = q.data;
  const shipments = useQuery({ queryKey: ["shipments", id, source], queryFn: () => getShipments(id, source), enabled: !!o && o.status !== "pending" && o.status !== "cancelled" });

  if (q.isLoading) return <ListSkeleton rows={4} />;
  if (q.error || !o) return <ErrorPanel message={q.error ? errorMessage(q.error) : "Order not found."} onRetry={() => void q.refetch()} />;

  return (
    <div className="space-y-3">
      <Header o={o} onChanged={() => void q.refetch()} />
      {shipments.data?.length ? (
        <Panel>
          <h2 className="mb-3 text-[20px] font-semibold">{shipments.data.length > 1 ? `Parcels (${shipments.data.length})` : "Parcel"}</h2>
          <div className="space-y-4">
            {shipments.data.map((s, i) => (
              <ShipmentCard key={s.id} s={s} n={shipments.data.length > 1 ? i + 1 : null} />
            ))}
          </div>
        </Panel>
      ) : null}
      <Items o={o} onChanged={() => void q.refetch()} />
      <div className="grid gap-3 md:grid-cols-2">
        <Panel>
          <h2 className="mb-2 text-[17px] font-semibold">Delivery address</h2>
          <AddressBlock a={o.shippingAddress} />
          {o.customerNote ? <p className="mt-2 text-[13px] text-ink-3">Note: {o.customerNote}</p> : null}
        </Panel>
        <Panel>
          <h2 className="mb-2 text-[17px] font-semibold">Payment</h2>
          {o.payment?.label ? <p className="mb-2 text-[13px] text-ink-3">{o.payment.label}</p> : null}
          <OrderTotals o={o} />
          {o.refundAmount ? (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <p className="mt-2 rounded-md bg-ok-ground px-3.5 py-2.5 text-[13px] text-ok">
              {rupees(o.refundAmount)} refunded{o.refundedAt ? ` on ${formatDate(o.refundedAt)}` : ""}. <Link href="/account/refunds" className="font-semibold underline">See refunds</Link>
            </p>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}

function Header({ o, onChanged }: { o: OrderView; onChanged: () => void }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const add = useCart((s) => s.add);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const unpaidOnline = !o.isCod && o.paymentStatus !== "paid" && o.status === "pending" && !o.partialCod?.advancePaid;
  const cancellable = CANCELLABLE.includes(o.status);
  const step = o.tracking?.step ?? null;
  const prefill = { name: (user?.displayName as string) ?? null, email: user?.email ?? null, contact: user?.phone ?? null };

  const pay = async (kind: "retry" | "online") => {
    setBusy(kind);
    try {
      const { intent } = kind === "retry" ? await ordersApi.paymentIntent(o.id, o.source) : await ordersApi.payOnline(o.id);
      const r = await payForOrder(o.id, intent, prefill, `Order ${o.orderNumber}`);
      if (r.status === "paid") toast.ok("Payment received");
      else if (r.status === "unconfirmed") toast.info("We could not confirm the payment yet. It will update here shortly.");
      else if (r.status === "failed" || r.message) toast.error(r.message ?? "Payment was not completed.");
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e, "Could not start the payment."));
    } finally {
      setBusy(null);
    }
  };

  const reorder = async () => {
    setBusy("reorder");
    let added = 0;
    const failed: string[] = [];
    for (const l of o.items) {
      if (!l.productId || o.source === "usedbooks") continue;
      try {
        await add(l.productId, l.quantity ?? 1);
        added++;
      } catch (e) {
        failed.push(`${l.productName}: ${errorMessage(e)}`);
      }
    }
    setBusy(null);
    if (failed.length) toast.error(failed.length === 1 ? failed[0] : `${failed.length} items could not be added.`);
    if (added) router.push("/cart");
  };

  const invoice = async (vendorId?: number) => {
    setBusy(`inv-${vendorId ?? "all"}`);
    try {
      await downloadPdf(`/orders/${o.id}/invoice`, { vendorId, source: o.source === "usedbooks" ? "usedbooks" : undefined }, `invoice-${o.orderNumber}.pdf`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const invoiced = o.vendors.filter((v) => v.invoiceNumber);

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold leading-[32px] tracking-[-0.008em] tabular-nums text-ink sm:text-[30px] sm:leading-[36px]">Order {o.orderNumber}</h1>
          <p className="text-[14px] text-ink-3">Placed {placedOn(o)}</p>
        </div>
        <Chip tone={statusTone(o.status)}>{orderHeadline(o)}</Chip>
      </div>

      {o.status === "cancelled" ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <p className="mt-3 rounded-md bg-bad-ground px-3.5 py-2.5 text-[13px] text-bad">
          Cancelled{o.cancelledAt ? ` on ${formatDate(o.cancelledAt)}` : ""}
          {o.cancellationReason ? `. Reason: ${o.cancellationReason}` : ""}
        </p>
      ) : step !== null ? (
        <div className="mt-4">
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <div className="rounded-lg bg-surface-2 p-4">
            <p className="text-[17px] font-semibold text-ink">{o.tracking?.label}</p>
            {o.tracking?.detail ? <p className="text-[14px] text-ink-3">{o.tracking.detail}</p> : null}
            {o.tracking?.etaLabel ?? o.delivery?.displayLabel ? <p className="mt-1 text-[14px] font-semibold text-ok">{o.tracking?.etaLabel ?? o.delivery?.displayLabel}</p> : null}
            <ol className="mt-4 hidden grid-cols-7 gap-1 sm:grid" aria-label="Order progress">
              {STEPS.map((st, i) => (
                <li key={st} className="min-w-0" aria-current={i === step ? "step" : undefined}>
                  <span className={cn("block h-1 circle", i <= step ? "bg-ok" : "bg-line")} />
                  <span className={cn("mt-1.5 block truncate text-[12px]", i === step ? "font-semibold text-ink" : i < step ? "text-ink-2" : "text-ink-3")}>{st}</span>
                </li>
              ))}
            </ol>
            <ol className="mt-4 sm:hidden" aria-label="Order progress">
              {STEPS.map((st, i) => (
                <li key={st} className="relative flex gap-3 pb-3 last:pb-0" aria-current={i === step ? "step" : undefined}>
                  {i < STEPS.length - 1 ? <span className={cn("absolute left-[5px] top-3 h-full w-0.5", i < step ? "bg-ok" : "bg-line")} aria-hidden /> : null}
                  <span className={cn("relative mt-1 h-3 w-3 shrink-0 circle", i < step ? "bg-ok" : i === step ? `bg-ok ${kitStyles.beat}` : "border-2 border-line-strong bg-surface")} aria-hidden />
                  <span className={cn("text-[14px]", i === step ? "font-semibold text-ink" : i < step ? "text-ink-2" : "text-ink-3")}>{st}</span>
                </li>
              ))}
            </ol>
          </div>
          {o.tracking?.nextStep ? <p className="mt-2 text-[13px] text-ink-3">{o.tracking.nextStep}</p> : null}
        </div>
      ) : o.delivery?.displayLabel ? (
        <p className="mt-3 text-[14px] font-semibold text-ok">{o.delivery.displayLabel}</p>
      ) : null}

      {o.delivery?.sameDay?.courierName ? (
        <p className="mt-2 text-[13px] text-ink-2">
          Delivery partner: {o.delivery.sameDay.courierName}
          {o.delivery.sameDay.courierPhone ? (
            <>
              {" "}
              <a href={`tel:${o.delivery.sameDay.courierPhone}`} className="font-semibold underline">
                {o.delivery.sameDay.courierPhone}
              </a>
            </>
          ) : null}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {unpaidOnline ? (
          <Button onClick={() => pay("retry")} loading={busy === "retry"}>
            Pay {rupees(o.totals.amountDue)}
          </Button>
        ) : null}
        {o.isCod && o.canPayOnline && o.payOnlineAmount ? (
          <Button onClick={() => pay("online")} loading={busy === "online"}>
            Pay {rupees(o.payOnlineAmount)} online{o.payOnlineSaves && toNumber(o.payOnlineSaves) > 0 ? ` and save ${rupees(o.payOnlineSaves)}` : ""}
          </Button>
        ) : null}
        {invoiced.length === 1 || (invoiced.length > 1 && o.invoiceNumber) ? (
          <Button variant="secondary" onClick={() => invoice(invoiced.length === 1 ? invoiced[0].vendorId : undefined)} loading={busy?.startsWith("inv")}>
            <Icon name="doc" size={16} /> Download invoice
          </Button>
        ) : invoiced.length > 1 ? (
          invoiced.map((v) => (
            <Button key={v.vendorId} variant="secondary" onClick={() => invoice(v.vendorId)} loading={busy === `inv-${v.vendorId}`}>
              <Icon name="doc" size={16} /> Invoice {v.storeName ?? v.invoiceNumber}
            </Button>
          ))
        ) : null}
        {o.source !== "usedbooks" ? (
          <Button variant="secondary" onClick={reorder} loading={busy === "reorder"}>
            Buy again
          </Button>
        ) : null}
        {cancellable ? (
          <Button variant="danger" onClick={() => setCancelOpen(true)}>
            Cancel order
          </Button>
        ) : null}
        <Link href={`/support?order=${encodeURIComponent(o.orderNumber)}`} className="inline-flex h-11 items-center px-2 text-[15px] font-semibold text-link hover:underline">
          Need help with this order?
        </Link>
      </div>
      {cancelOpen ? <CancelSheet o={o} onClose={() => setCancelOpen(false)} onDone={onChanged} /> : null}
    </Panel>
  );
}

const CANCEL_REASONS = ["Ordered by mistake", "Found a better price", "Delivery is taking too long", "Want to change the address", "Want to change items or quantity", "Other"];

function CancelSheet({ o, onClose, onDone }: { o: OrderView; onClose: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState<string | null>(null);
  const [other, setOther] = useState("");
  const paid = o.paymentStatus === "paid" || toNumber(o.totals.walletAmountUsed) > 0 || !!o.partialCod?.advancePaid;
  const [method, setMethod] = useState<"wallet" | "original_payment" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const text = reason === "Other" ? other.trim() : reason;
  const ok = !!text && (!paid || !!method);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await ordersApi.cancel(o.id, { reason: text?.slice(0, 500), ...(paid && method ? { refundMethod: method } : {}) }, o.source);
      toast.ok(r.refund?.message ?? "Order cancelled");
      void qc.invalidateQueries({ queryKey: ["orders"] });
      onDone();
      onClose();
    } catch (e) {
      setErr(errorMessage(e, "Could not cancel this order."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={`Cancel order ${o.orderNumber}`}>
      <fieldset>
        <legend className="mb-2 text-[14px] font-bold">Why are you cancelling?</legend>
        <div className="space-y-1.5">
          {CANCEL_REASONS.map((r) => (
            <label key={r} className="flex items-center gap-2 text-[14px]">
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--color-brand)]" />
              {r}
            </label>
          ))}
        </div>
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        {reason === "Other" ? <textarea value={other} onChange={(e) => setOther(e.target.value)} rows={2} maxLength={500} placeholder="Tell us more" className="mt-2 w-full rounded-md border border-line bg-surface px-3.5 py-2 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" /> : null}
      </fieldset>
      {paid ? (
        <fieldset className="mt-4">
          <legend className="mb-2 text-[14px] font-bold">Where should the refund go?</legend>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="radio" name="refund" checked={method === "wallet"} onChange={() => setMethod("wallet")} className="mt-1 accent-[var(--color-brand)]" />
            <span>
              Kitabwalah wallet <span className="block text-[12px] text-ink-3">Instant</span>
            </span>
          </label>
          <label className="mt-1.5 flex items-start gap-2 text-[14px]">
            <input type="radio" name="refund" checked={method === "original_payment"} onChange={() => setMethod("original_payment")} className="mt-1 accent-[var(--color-brand)]" />
            <span>
              Original payment method <span className="block text-[12px] text-ink-3">5 to 7 working days</span>
            </span>
          </label>
        </fieldset>
      ) : null}
      {err ? <p className="mt-3 text-[13px] text-bad">{err}</p> : null}
      <Button variant="danger" className="mt-4 w-full" disabled={!ok} loading={busy} onClick={submit}>
        Cancel order
      </Button>
    </Sheet>
  );
}

function returnableUntil(o: OrderView): number | null {
  if (o.status !== "delivered") return null;
  const t = new Date(o.delivery?.deliveredAt ?? o.updatedAt).getTime();
  return Number.isFinite(t) ? t + RETURN_WINDOW_DAYS * 86_400_000 : null;
}

function Items({ o, onChanged }: { o: OrderView; onChanged: () => void }) {
  const [ret, setRet] = useState<OrderLine | null>(null);
  const until = returnableUntil(o);
  // eslint-disable-next-line react-hooks/purity -- the window is judged at render time, like the app
  const open = until !== null && Date.now() <= until;
  return (
    <Panel>
      <h2 className="text-[17px] font-semibold">Items</h2>
      <ul className="divide-y divide-line-soft">
        {o.items.map((l, i) => (
          <li key={l.id ?? i} className="flex items-center gap-3 py-3">
            <LineThumb src={l.productImage} />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[14px] font-semibold">{l.productName}</p>
              <p className="text-[12px] text-ink-3">
                Qty {l.quantity ?? 1}
                {l.unitPrice ? ` at ${rupees(l.unitPrice)}` : ""}
                {l.status && l.status !== "active" ? `. ${l.status.replace(/_/g, " ")}` : ""}
              </p>
              {open && l.id && (!l.status || l.status === "active") ? (
                <button type="button" onClick={() => setRet(l)} className="mt-1 text-[14px] font-semibold text-link hover:underline">
                  Return this item
                </button>
              ) : null}
            </div>
            {l.totalPrice ? <span className="text-[14px] font-semibold tabular-nums">{rupees(l.totalPrice)}</span> : null}
          </li>
        ))}
      </ul>
      {open && until ? <p className="mt-1 text-[12px] text-ink-3">Returns are open until {formatDate(new Date(until).toISOString())}.</p> : null}
      {ret ? <ReturnSheet o={o} line={ret} onClose={() => setRet(null)} onDone={onChanged} /> : null}
    </Panel>
  );
}

function ReturnSheet({ o, line, onClose, onDone }: { o: OrderView; line: OrderLine; onClose: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState(line.quantity ?? 1);
  const [method, setMethod] = useState<"wallet" | "original_payment" | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ok = !!reason && !!method && (reason !== "other" || desc.trim().length > 0);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setErr(null);
    try {
      for (const f of Array.from(files).slice(0, 6 - photos.length)) {
        if (!f.type.startsWith("image/")) continue;
        const url = await uploadImage(f, "return");
        setPhotos((p) => [...p, url].slice(0, 6));
      }
    } catch (e) {
      setErr(errorMessage(e, "Could not upload the photo. You can send the request without it."));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!reason || !method || !line.id) return;
    setBusy(true);
    setErr(null);
    try {
      await returnsApi.create({
        orderItemId: line.id,
        reason,
        refundMethod: method,
        reasonDescription: desc.trim() || undefined,
        proofImages: photos.length ? photos : undefined,
        quantity: (line.quantity ?? 1) > 1 ? qty : undefined,
        source: o.source === "usedbooks" ? "usedbooks" : undefined,
      });
      toast.ok("Return requested. We will review it shortly.");
      void qc.invalidateQueries({ queryKey: ["returns"] });
      onDone();
      onClose();
    } catch (e) {
      setErr(errorMessage(e, "Could not request the return."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title="Return an item">
      <p className="mb-3 text-[14px] font-semibold">{line.productName}</p>
      <fieldset>
        <legend className="mb-2 text-[14px] font-bold">Reason</legend>
        <div className="space-y-1.5">
          {RETURN_REASONS.map((r) => (
            <label key={r.value} className="flex items-center gap-2 text-[14px]">
              <input type="radio" name="ret-reason" checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-[var(--color-brand)]" />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">{reason === "other" ? "Describe the problem" : "Details (optional)"}</span>
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <textarea value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 2000))} rows={3} className="w-full rounded-md border border-line bg-surface px-3.5 py-2 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
      </label>
      {(line.quantity ?? 1) > 1 ? (
        <label className="mt-3 flex items-center gap-2 text-[14px]">
          Quantity to return
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-9 rounded-md border border-line bg-surface px-2">
            {Array.from({ length: line.quantity ?? 1 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="mt-3">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Photos (up to 6)</span>
        <div className="flex flex-wrap gap-2">
          {photos.map((p) => (
            <span key={p} className="relative h-16 w-16 overflow-hidden rounded-sm bg-surface-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setPhotos((x) => x.filter((y) => y !== p))} aria-label="Remove photo" className="absolute right-0 top-0 grid h-5 w-5 place-items-center bg-ink/70 text-surface">
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          {photos.length < 6 ? (
            <label className={cn("grid h-16 w-16 cursor-pointer place-items-center rounded-sm border border-dashed border-line-strong text-ink-3 hover:border-ink-3", uploading && "opacity-60")}>
              <Icon name="upload" size={20} />
              <span className="sr-only">Add photo</span>
              <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={(e) => void onFiles(e.target.files)} />
            </label>
          ) : null}
        </div>
      </div>
      <fieldset className="mt-4">
        <legend className="mb-2 text-[14px] font-bold">Refund to</legend>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="radio" name="ret-method" checked={method === "wallet"} onChange={() => setMethod("wallet")} className="accent-[var(--color-brand)]" />
          Kitabwalah wallet
        </label>
        <label className="mt-1.5 flex items-center gap-2 text-[14px]">
          <input type="radio" name="ret-method" checked={method === "original_payment"} onChange={() => setMethod("original_payment")} className="accent-[var(--color-brand)]" />
          Original payment method
        </label>
      </fieldset>
      {err ? <p className="mt-3 text-[13px] text-bad">{err}</p> : null}
      <Button className="mt-4 w-full" disabled={!ok || uploading} loading={busy} onClick={submit}>
        Request return
      </Button>
    </Sheet>
  );
}

const SHIPMENT_STATUS: Record<string, string> = {
  pending: "Getting ready",
  assigned: "Courier assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delivery_failed: "Delivery attempt failed",
  returned_to_seller: "Returned to seller",
};

function ShipmentCard({ s, n }: { s: Shipment; n: number | null }) {
  const events = [...(s.events ?? [])].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <div className="rounded-lg bg-surface-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[16px] font-semibold">
          {n ? `Parcel ${n}: ` : ""}
          {SHIPMENT_STATUS[s.status] ?? s.status.replace(/_/g, " ")}
        </p>
        {s.courierName ? <span className="text-[13px] text-ink-3">{s.courierName}</span> : null}
      </div>
      {s.contents?.length ? <p className="mt-1 text-[13px] text-ink-3">{s.contents.map((c) => `${c.productName}${c.quantity > 1 ? ` x${c.quantity}` : ""}`).join(", ")}</p> : null}
      {s.estimatedDeliveryDate && s.status !== "delivered" ? <p className="mt-1 text-[13px] font-semibold text-ok">Expected by {formatDate(s.estimatedDeliveryDate, { weekday: "short", day: "numeric", month: "short" })}</p> : null}
      {s.actualDeliveredAt ? <p className="mt-1 text-[13px] text-ok">Delivered {formatDate(s.actualDeliveredAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p> : null}
      {s.failedReason ? <p className="mt-1 text-[13px] text-bad">{s.failedReason}</p> : null}
      {s.deliveryOtp && !s.otpVerifiedAt && s.status !== "delivered" ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="mt-3 inline-flex items-center gap-3 rounded-md bg-brand-tint px-4 py-2.5">
          <span className="text-[13px] text-ink-2">Delivery code</span>
          <span className="font-mono text-[20px] font-bold tracking-[0.2em]">{s.deliveryOtp}</span>
        </div>
      ) : null}
      {s.deliveryOtp && !s.otpVerifiedAt && s.status !== "delivered" ? <p className="mt-1 text-[12px] text-ink-3">Share this code with the delivery partner only when you receive the parcel.</p> : null}
      {s.collectOnDelivery && toNumber(s.collectOnDelivery) > 0 ? <p className="mt-1 text-[13px] text-ink-2">Pay {rupees(s.collectOnDelivery)} in cash for this parcel.</p> : null}
      {s.deliveryPerson ? (
        <p className="mt-1 text-[13px] text-ink-2">
          {s.deliveryPerson.name}{" "}
          <a href={`tel:${s.deliveryPerson.phone}`} className="font-semibold underline">
            {s.deliveryPerson.phone}
          </a>
        </p>
      ) : null}
      {s.trackingId ? (
        <p className="mt-1 text-[13px] text-ink-2">
          Tracking ID <span className="font-mono font-semibold">{s.trackingId}</span>
          {s.trackingUrl ? (
            <>
              {" "}
              <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold underline">
                Track on courier site <Icon name="external" size={12} />
              </a>
            </>
          ) : null}
        </p>
      ) : null}
      {events.length ? (
        <ol className="mt-4">
          {events.map((e, i) => (
            <li key={`${e.occurredAt}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
              {i < events.length - 1 ? <span className="absolute left-[5px] top-3 h-full w-0.5 bg-line" aria-hidden /> : null}
              <span className={cn("relative mt-1 h-3 w-3 shrink-0 circle", i === 0 ? `bg-ok ${kitStyles.beat}` : "border-2 border-line-strong bg-surface")} aria-hidden />
              <div className="min-w-0">
              <p className={cn("text-[14px]", i === 0 ? "font-semibold text-ink" : "text-ink-2")}>{e.label}</p>
              <p className="text-[12px] text-ink-3">
                {formatDate(e.occurredAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                {e.location ? `, ${e.location}` : ""}
              </p>
              {e.remarks ? <p className="text-[12px] text-ink-3">{e.remarks}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
