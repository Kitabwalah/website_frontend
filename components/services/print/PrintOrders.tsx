"use client";
/** My print orders (GET /print/orders), with the line details and a short-lived file link. */
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { printApi } from "../api";
import { ErrorNote, InfoNote, ListSkeleton, LoginPrompt, StatusPill, rupeesFromPaise, toneFor, useSignedIn } from "../ui";
import { PRINT_BINDING_LABELS, PRINT_PAPER_LABELS, PRINT_STATUS_LABELS, type PrintOrder, type PrintPaperSize } from "../types";

export function PrintOrders() {
  const { ready, signedIn } = useSignedIn();
  const placed = useSearchParams().get("placed");
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["print-orders", page], queryFn: () => printApi.orders(page), enabled: signedIn });

  if (!ready) return <ListSkeleton />;
  if (!signedIn) return <LoginPrompt title="Log in to see your print orders" reason="Log in to see your print orders." />;

  return (
    <div className="space-y-3">
      {placed ? <InfoNote icon="check">Your print order is placed. We will update its status here as the shop prints and dispatches it.</InfoNote> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error, "Could not load your print orders.")} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <div className="rounded-sm border border-line bg-surface">
          <EmptyState icon={<Icon name="printer" size={40} />} title="No print orders yet" body="Upload a PDF or DOCX and we print and deliver it." action={<ButtonLink href="/print">Print documents</ButtonLink>} />
        </div>
      ) : (
        <>
          {q.data.items.map((o) => (
            <OrderCard key={o.id} o={o} highlight={String(o.id) === placed} />
          ))}
          {q.data.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-[13px] text-ink-3">
                Page {page} of {q.data.totalPages}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= q.data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function OrderCard({ o, highlight }: { o: PrintOrder; highlight: boolean }) {
  const [open, setOpen] = useState(highlight);
  const showDelivery = o.delivery?.label && o.status !== "completed" && o.status !== "cancelled";
  const openFile = async (documentId: number) => {
    try {
      const l = await printApi.documentLink(documentId);
      window.open(l.url, "_blank", "noopener");
    } catch (e) {
      const status = (e as { status?: number }).status;
      toast.error(status === 410 ? "File deleted after your order was completed." : errorMessage(e, "Unable to open this file right now."));
    }
  };
  return (
    <article className={`rounded-sm border bg-surface ${highlight ? "border-ink" : "border-line"}`}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left" aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">{o.printOrderNumber}</p>
          <p className="text-[13px] text-ink-3">
            {formatDate(o.createdAt)}, {o.items.length} {o.items.length === 1 ? "document" : "documents"}
          </p>
        </div>
        <StatusPill label={PRINT_STATUS_LABELS[o.status] ?? o.status} tone={toneFor(o.status)} />
        <span className="w-24 text-right font-bold tabular-nums text-ink">{rupeesFromPaise(o.totalPaise)}</span>
        <Icon name="chevronDown" size={18} className={`text-ink-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="border-t border-line px-4 pb-4 pt-3 text-[13px]">
          {showDelivery ? <p className="mb-2 font-semibold text-ok">{o.delivery!.label}</p> : null}
          {o.cancellationReason ? <p className="mb-2 text-bad">Cancelled: {o.cancellationReason}</p> : null}
          <ul className="divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{i.documentName}</p>
                  <p className="text-ink-3">
                    {i.pages} pages, {i.copies} {i.copies === 1 ? "copy" : "copies"}, {i.colourMode === "colour" ? "colour" : "black and white"}, {PRINT_PAPER_LABELS[i.paperSize as PrintPaperSize] ?? i.paperSize}, {i.side === "double" ? "double sided" : "single sided"}
                    {i.binding !== "none" ? `, ${PRINT_BINDING_LABELS[i.binding]}` : ""}
                  </p>
                  {i.instructions ? <p className="text-ink-3">Note: {i.instructions}</p> : null}
                </div>
                <span className="tabular-nums text-ink">{rupeesFromPaise(i.lineTotalPaise)}</span>
                <button type="button" onClick={() => openFile(i.documentId)} className="font-semibold text-ink-2 underline underline-offset-2">
                  View file
                </button>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-line pt-2">
            <div className="flex justify-between">
              <dt className="text-ink-3">GST</dt>
              <dd className="tabular-nums">{rupeesFromPaise(o.gstPaise)}</dd>
            </div>
            <div className="flex justify-between font-bold">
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
              <dd>{o.pincode}</dd>
            </div>
          </dl>
          <div className="mt-3">
            <ButtonLink href={`/support?order=${encodeURIComponent(o.printOrderNumber)}`} variant="ghost" size="sm">
              Get help with this order
            </ButtonLink>
          </div>
        </div>
      ) : null}
    </article>
  );
}
