"use client";
/** /track-order. The backend has no public order lookup, so tracking needs
 *  the account that placed the order: signed in, pick an order; otherwise log in. */
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { rupees } from "@/lib/format";
import { Button, ButtonLink, EmptyState, Skeleton } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { Container } from "@/components/ui/primitives";
import { ordersApi } from "@/components/checkout/commerce";
import { Chip, LineThumb, orderHeadline, placedOn, statusTone } from "./orderBits";

export function TrackOrder() {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const q = useQuery({ queryKey: ["orders", "track"], queryFn: () => ordersApi.list({ page: 1, limit: 10 }), enabled: hydrated && !!token });

  return (
    <Container className="py-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.01em]">Track your order</h1>
        {!hydrated ? (
          <Skeleton className="mt-4 h-48 rounded-sm" />
        ) : !token ? (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <div className="mt-4 rounded-lg bg-surface">
            <EmptyState
              icon={<Icon name="truck" size={44} />}
              title="Log in to track your order"
              body="Use the mobile number or email you ordered with. Orders from the app show up too."
              action={
                <Button size="lg" onClick={() => openLogin("Log in to track your order.")}>
                  Log in
                </Button>
              }
            />
          </div>
        ) : q.isLoading ? (
          <Skeleton className="mt-4 h-48 rounded-sm" />
        ) : q.error ? (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <p className="mt-4 rounded-md bg-bad-ground px-3.5 py-2.5 text-[14px] text-bad">{errorMessage(q.error)}</p>
        ) : q.data?.orders.length ? (
          <>
            <p className="mt-1 text-[14px] text-ink-3">Choose an order to see where it is.</p>
            <ul className="mt-4 space-y-2">
              {q.data.orders.map((o) => (
                <li key={`${o.source ?? "k"}-${o.id}`}>
                  {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                  <Link href={`/account/orders/${o.id}${o.source === "usedbooks" ? "?source=usedbooks" : ""}`} className="flex items-center gap-3 rounded-lg bg-surface p-3 hover:border-line-strong">
                    <LineThumb src={o.items[0]?.productImage} size={52} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold">{o.orderNumber}</span>
                      <span className="block text-[12px] text-ink-3">
                        {placedOn(o)}. {rupees(o.totals.total)}
                      </span>
                      {o.delivery?.displayLabel && o.status !== "delivered" && o.status !== "cancelled" ? <span className="block text-[13px] font-semibold text-ok">{o.delivery.displayLabel}</span> : null}
                    </span>
                    <Chip tone={statusTone(o.status)}>{orderHeadline(o)}</Chip>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 text-center">
              <ButtonLink href="/account/orders" variant="secondary">
                See all orders
              </ButtonLink>
            </div>
          </>
        ) : (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <div className="mt-4 rounded-lg bg-surface">
            <EmptyState title="No orders on this account" body="If you ordered with another number or email, log in with that one." action={<ButtonLink href="/shop">Shop books</ButtonLink>} />
          </div>
        )}
      </div>
    </Container>
  );
}
