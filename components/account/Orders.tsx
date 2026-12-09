"use client";
/** /account/orders: GET /orders, newest first, filtered by status. */
import Link from "next/link";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn, rupees } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/primitives";
import { ordersApi } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, PageTitle } from "./AccountShell";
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
      <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            aria-pressed={status === f.value}
            className={cn("h-9 shrink-0 rounded-md border px-3 text-[13px] font-semibold", status === f.value ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3")}
          >
            {f.label}
          </button>
        ))}
      </div>
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton rows={4} />
      ) : orders.length === 0 && !q.error ? (
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="box" size={44} />} title={status ? "No orders with this status" : "No orders yet"} body={status ? undefined : "Orders you place on the website or the app show up here."} action={status ? undefined : <ButtonLink href="/shop">Shop books</ButtonLink>} />
        </div>
      ) : (
        <ul className="space-y-2">
          {orders.map((o) => (
            <li key={`${o.source ?? "k"}-${o.id}`}>
              <Link href={`/account/orders/${o.id}${o.source === "usedbooks" ? "?source=usedbooks" : ""}`} className="block rounded-lg border border-transparent bg-surface p-4 hover:border-line-strong">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-bold">{o.orderNumber}</p>
                    <p className="text-[12px] text-ink-3">Placed {placedOn(o)}</p>
                  </div>
                  <Chip tone={statusTone(o.status)}>{orderHeadline(o)}</Chip>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  {o.items.slice(0, 4).map((l, i) => (
                    <LineThumb key={l.id ?? i} src={l.productImage} size={52} />
                  ))}
                  {o.items.length > 4 ? <span className="text-[13px] text-ink-3">+{o.items.length - 4} more</span> : null}
                  <span className="ml-auto text-right">
                    <span className="block text-[15px] font-extrabold tabular-nums">{rupees(o.totals.total)}</span>
                    <span className="block text-[12px] text-ink-3">{o.payment?.label ?? (o.isCod ? "Cash on delivery" : "Prepaid")}</span>
                  </span>
                </div>
                {o.delivery?.displayLabel && o.status !== "cancelled" && o.status !== "delivered" ? <p className="mt-2 text-[13px] font-semibold text-ok">{o.delivery.displayLabel}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {q.hasNextPage ? (
        <div className="mt-3 text-center">
          <Button variant="secondary" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
            Show more orders
          </Button>
        </div>
      ) : null}
    </div>
  );
}
