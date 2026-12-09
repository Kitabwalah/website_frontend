"use client";
import { asset } from "@/lib/assets";
/**
 * My print orders (GET /print/orders): status chips, a progress track built
 * from the order's real status, line details, a short-lived file link and the
 * GST invoice for paid orders. After placing, the new order gets the app's
 * success tick.
 */
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn, formatDate } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { Lottie } from "@/components/motion/Lottie";
import { toast } from "@/components/ui/Toast";
import { printApi } from "../api";
import { Empty, ErrorNote, ListSkeleton, LoginPrompt, StatusPill, primaryCta, rupeesFromPaise, toneFor, useSignedIn } from "../ui";
import { r12, r20, capsule } from "../shape";
import m from "../motion.module.css";
import { PRINT_BINDING_LABELS, PRINT_PAPER_LABELS, PRINT_STATUS_LABELS, type PrintOrder, type PrintOrderStatus, type PrintPaperSize } from "../types";

const TRACK: { status: PrintOrderStatus; label: string }[] = [
  { status: "pending", label: "Placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "printing", label: "Printing" },
  { status: "ready", label: "Ready" },
  { status: "completed", label: "Completed" },
];

export function PrintOrders() {
  const { ready, signedIn } = useSignedIn();
  const placed = useSearchParams().get("placed");
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["print-orders", page], queryFn: () => printApi.orders(page), enabled: signedIn });
  const placedOrder = placed ? q.data?.items.find((o) => String(o.id) === placed) : undefined;

  if (!ready) return <ListSkeleton />;
  if (!signedIn) return <LoginPrompt title="Log in to see your print orders" body="Your print orders from the app and the website show here." reason="Log in to see your print orders." />;

  return (
    <div className={cn("space-y-4", m.vars)}>
      {placed ? (
        <section className={cn(r20, "flex flex-col items-center bg-surface px-6 py-8 text-center", m.rise)} aria-live="polite">
          <Lottie src={asset("/lottie/green-tick.json")} className="h-24 w-24" label="Order placed" />
          <h2 className="mt-2 text-[28px] font-bold leading-[34px] tracking-[-0.008em] text-ink">Print order placed</h2>
          <p className="mt-1.5 max-w-[46ch] text-[15px] leading-[22px] text-ink-2">
            {placedOrder ? `${placedOrder.printOrderNumber}. ` : ""}We will update its status here as the shop prints and sends it.
          </p>
          <Link href="/print" className="mt-4 text-[15px] font-semibold text-link hover:underline">
            Print more documents
          </Link>
        </section>
      ) : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error, "Could not load your print orders.")} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <div className={cn(r20, "bg-surface")}>
          <Empty
            art={<Image src={asset("/illustrations/print/books-box.webp")} alt="" width={735} height={671} className="h-auto w-[200px]" />}
            title="No print orders yet"
            body="Upload a PDF or DOCX and we print and deliver it."
            action={
              <Link href="/print" className={primaryCta("min-w-[200px]")}>
                Print documents
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {q.data.items.map((o, i) => (
            <OrderCard key={o.id} o={o} highlight={String(o.id) === placed} i={i} />
          ))}
          {q.data.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <PagerButton disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </PagerButton>
              <span className="text-[14px] tabular-nums text-ink-3">
                Page {page} of {q.data.totalPages}
              </span>
              <PagerButton disabled={page >= q.data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </PagerButton>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function PagerButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={cn(r12, "h-10 bg-surface px-4 text-[14px] font-semibold text-ink transition-[background-color,transform] hover:bg-surface-2 active:scale-[.97] disabled:opacity-40")} />;
}

function Track({ status }: { status: PrintOrderStatus }) {
  if (status === "cancelled") return null;
  const at = TRACK.findIndex((t) => t.status === status);
  return (
    <ol className="mt-4 grid grid-cols-5 gap-1" aria-label="Order progress">
      {TRACK.map((t, i) => {
        const done = i <= at;
        return (
          <li key={t.status} className="min-w-0" aria-current={i === at ? "step" : undefined}>
            <span className={cn(capsule, "block h-1 overflow-hidden bg-line")}>
              <span className={cn(capsule, "block h-full origin-left bg-print transition-transform duration-500")} style={{ transform: `scaleX(${done ? 1 : 0})`, transitionDelay: `${i * 80}ms` }} />
            </span>
            <span className={cn("mt-1.5 block truncate text-[12px]", i === at ? "font-semibold text-ink" : done ? "text-ink-2" : "text-ink-3")}>{t.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderCard({ o, highlight, i }: { o: PrintOrder; highlight: boolean; i: number }) {
  const [open, setOpen] = useState(highlight);
  const [downloading, setDownloading] = useState(false);
  const showDelivery = o.delivery?.label && o.status !== "completed" && o.status !== "cancelled";
  const canInvoice = ["paid", "partially_refunded", "refunded"].includes((o.paymentStatus || "").toLowerCase());
  const openFile = async (documentId: number) => {
    try {
      const l = await printApi.documentLink(documentId);
      window.open(l.url, "_blank", "noopener");
    } catch (e) {
      const status = (e as { status?: number }).status;
      toast.error(status === 410 ? "File deleted after your order was completed." : errorMessage(e, "Unable to open this file right now."));
    }
  };
  const invoice = async () => {
    setDownloading(true);
    try {
      const blob = await printApi.invoice(o.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${o.printOrderNumber}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      toast.error(errorMessage(e, "Could not download the invoice."));
    } finally {
      setDownloading(false);
    }
  };
  return (
    <article className={cn(r20, "bg-surface", highlight && "ring-2 ring-print", m.rise)} style={{ ["--i" as string]: Math.min(i, 6) } as CSSProperties}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full p-5 text-left" aria-expanded={open}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-print-tint text-print">
            <Icon name="printer" size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold text-ink">{o.printOrderNumber}</p>
            <p className="text-[14px] text-ink-3">
              Placed {formatDate(o.createdAt)}, {o.items.length} {o.items.length === 1 ? "document" : "documents"}
            </p>
          </div>
          <StatusPill label={PRINT_STATUS_LABELS[o.status] ?? o.status} tone={toneFor(o.status)} />
          <span className="text-right text-[17px] font-bold tabular-nums text-ink">{rupeesFromPaise(o.totalPaise)}</span>
          <Icon name="chevronDown" size={18} className={cn("text-ink-3 transition-transform duration-200", open && "rotate-180")} />
        </div>
        <Track status={o.status} />
        {showDelivery ? (
          <p className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-ok">
            <Icon name="clock" size={16} /> {o.delivery!.label}
          </p>
        ) : null}
      </button>
      {open ? (
        <div className={cn("border-t border-line-soft px-5 pb-5 pt-3 text-[14px]", m.fadeIn)}>
          {o.cancellationReason ? <p className="mb-2 text-bad">Cancelled: {o.cancellationReason}</p> : null}
          <ul>
            {o.items.map((it, k) => (
              <li key={it.id} className={cn("flex flex-wrap items-center gap-3 py-3", k < o.items.length - 1 && "border-b border-line-soft")}>
                <Icon name="doc" size={20} className="shrink-0 text-print" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{it.documentName}</p>
                  <p className="text-ink-3">
                    {it.pages} pages, {it.copies} {it.copies === 1 ? "copy" : "copies"}, {it.colourMode === "colour" ? "colour" : "black and white"}, {PRINT_PAPER_LABELS[it.paperSize as PrintPaperSize] ?? it.paperSize}, {it.side === "double" ? "both sides" : "single side"}
                    {it.binding !== "none" ? `, ${PRINT_BINDING_LABELS[it.binding]}` : ""}
                  </p>
                  {it.instructions ? <p className="text-ink-3">Note: {it.instructions}</p> : null}
                </div>
                <span className="tabular-nums text-ink">{rupeesFromPaise(it.lineTotalPaise)}</span>
                <button type="button" onClick={() => openFile(it.documentId)} className={cn(r12, "h-9 border border-line px-3 text-[13px] font-semibold text-ink hover:bg-surface-2")}>
                  View
                </button>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1.5 border-t border-dashed border-line-strong pt-3">
            <div className="flex justify-between">
              <dt className="text-ink-3">GST, included</dt>
              <dd className="tabular-nums">{rupeesFromPaise(o.gstPaise)}</dd>
            </div>
            <div className="flex justify-between text-[16px] font-bold">
              <dt>Total</dt>
              <dd className="tabular-nums">{rupeesFromPaise(o.totalPaise)}</dd>
            </div>
            <div className="flex justify-between text-ink-3">
              <dt>Payment</dt>
              <dd>
                {o.paymentMethod === "wallet" ? "Wallet" : "Online"}, {o.paymentStatus}
              </dd>
            </div>
            <div className="flex justify-between text-ink-3">
              <dt>Delivery pincode</dt>
              <dd className="tabular-nums">{o.pincode}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {canInvoice ? (
              <button type="button" onClick={invoice} disabled={downloading} className={cn(r12, "inline-flex h-10 items-center gap-2 border border-line px-4 text-[14px] font-semibold text-ink hover:bg-surface-2 disabled:opacity-50")}>
                <Icon name="doc" size={16} /> {downloading ? "Downloading" : "Download invoice"}
              </button>
            ) : null}
            <Link href={`/support?order=${encodeURIComponent(o.printOrderNumber)}`} className={cn(r12, "inline-flex h-10 items-center px-4 text-[14px] font-semibold text-link hover:bg-surface-2")}>
              Get help with this order
            </Link>
          </div>
        </div>
      ) : null}
    </article>
  );
}
