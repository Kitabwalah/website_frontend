"use client";
/** Refunds (GET /refunds, choose wallet or original payment). Wallet, coupons and gift cards live in components/profile. */
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { formatDate, rupees } from "@/lib/format";
import { Button, EmptyState } from "@/components/checkout/kit";
import { toast } from "@/components/ui/Toast";
import { ErrorPanel, ListSkeleton, PageTitle } from "./AccountShell";
import { WalletArt } from "@/components/profile/art";
import { Chip } from "./orderBits";
import { REFUND_METHOD, REFUND_SOURCE, REFUND_STATUS, refundsApi, type RefundView } from "./accountApi";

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
          <EmptyState art={<WalletArt className="mb-5" />} title="No refunds" body="Refunds for cancelled orders and returns show up here." />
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
