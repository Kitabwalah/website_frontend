"use client";
/** /account/orders: GET /orders, newest first, filtered by status. */
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn, rupees } from "@/lib/format";
import { Button, ButtonLink, EmptyState } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { ordersApi } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, PageTitle } from "./AccountShell";
import { ART, Art } from "@/components/profile/art";
import { Chip, LineThumb, orderHeadline, placedOn, statusTone } from "./orderBits";

const FILTERS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "Awaiting confirmation" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Being packed" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "return_requested", label: "Returns" },
];

export function Orders() {
  const [status, setStatus] = useState("");
  const q = useInfiniteQuery({
    queryKey: ["orders", status],
    queryFn: ({ pageParam }) => ordersApi.list({ page: pageParam, limit: 10, status: status || undefined }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  const orders = q.data?.pages.flatMap((p) => p.orders) ?? [];

  return (
    <div>
      <PageTitle title="Your orders" />
      <div className="no-scrollbar -mx-3 mb-4 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            aria-pressed={status === f.value}
            className={cn("h-9 shrink-0 circle px-3.5 text-[14px] transition-[background-color,transform] duration-150 active:scale-[.97]", status === f.value ? "bg-brand-tint font-semibold text-ink" : "bg-surface font-medium text-ink-2 hover:text-ink")}
          >
            {f.label}
          </button>
        ))}
      </div>
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton rows={4} />
      ) : orders.length === 0 && !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-2xl bg-surface">
          <EmptyState art={<Art {...ART.emptyOrders} height={150} className="mb-5" />} title={status ? "No orders with this status" : "No orders yet"} body={status ? undefined : "Orders you place on the website or the app show up here."} action={status ? undefined : <ButtonLink href="/shop" size="lg">Shop books</ButtonLink>} />
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={`${o.source ?? "k"}-${o.id}`}>
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <Link href={`/account/orders/${o.id}${o.source === "usedbooks" ? "?source=usedbooks" : ""}`} className="group block rounded-lg bg-surface p-4 transition-[transform,background-color] duration-200 hover:bg-surface-2 active:scale-[.99] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[16px] font-semibold tabular-nums text-ink">{o.orderNumber}</p>
                    <p className="text-[13px] text-ink-3">Placed {placedOn(o)}</p>
                  </div>
                  <Chip tone={statusTone(o.status)}>{orderHeadline(o)}</Chip>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  {(o.items ?? []).slice(0, 4).map((l, i) => (
                    <LineThumb key={l.id ?? i} src={l.productImage} size={52} />
                  ))}
                  {(o.items?.length ?? 0) > 4 ? <span className="text-[13px] text-ink-3">+{(o.items?.length ?? 0) - 4} more</span> : null}
                  <span className="ml-auto text-right">
                    <span className="block text-[17px] font-semibold tabular-nums">{rupees(o.totals?.total)}</span>
                    <span className="block text-[12px] text-ink-3">{o.payment?.label ?? (o.isCod ? "Cash on delivery" : "Prepaid")}</span>
                  </span>
                </div>
                {o.delivery?.displayLabel && o.status !== "cancelled" && o.status !== "delivered" ? <p className="mt-3 flex items-center gap-1.5 border-t border-line-soft pt-3 text-[14px] font-semibold text-ok"><Icon name="truck" size={16} />{o.delivery?.displayLabel}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {q.hasNextPage ? (
        <div className="mt-3 text-center">
          <Button variant="outline" size="lg" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
            Show more orders
          </Button>
        </div>
      ) : null}
    </div>
  );
}
