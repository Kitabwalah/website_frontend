"use client";
/** /order/[id]/success. Reads the order back (GET /orders/:id) so every
 *  figure is the server's. Fires GA4 `purchase` once the order is really
 *  placed (COD, wallet or paid). An unpaid online order offers a retry. */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { errorMessage } from "@/lib/api";
import { track } from "@/lib/analytics";
import { payForOrder } from "@/lib/payments";
import { rupees } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";
import { AddressBlock, OrderLines, OrderTotals, orderHeadline, placedOn, trackPurchaseOnce } from "@/components/account/orderBits";
import { ordersApi } from "./commerce";

export function OrderSuccess({ id }: { id: string }) {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user);
  const openLogin = useAuth((s) => s.openLogin);
  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["order", id], queryFn: () => ordersApi.get(id), enabled: hydrated && !!token && /^\d+$/.test(id) });
  const o = q.data;
  const unpaidOnline = !!o && !o.isCod && o.paymentStatus !== "paid" && o.status === "pending" && !o.partialCod?.advancePaid;

  useEffect(() => {
    if (o && !unpaidOnline && o.status !== "cancelled") trackPurchaseOnce(o, track);
  }, [o, unpaidOnline]);

  if (!hydrated || (token && q.isLoading)) {
    return (
      <Container className="py-8">
        <Skeleton className="mx-auto h-80 max-w-2xl rounded-lg" />
      </Container>
    );
  }
  if (!token) {
    return (
      <Container className="py-8">
        <div className="mx-auto max-w-lg rounded-lg bg-surface">
          <EmptyState title="Log in to see this order" action={<Button onClick={() => openLogin()}>Log in</Button>} />
        </div>
      </Container>
    );
  }
  if (q.error || !o) {
    return (
      <Container className="py-8">
        <div className="mx-auto max-w-lg rounded-lg bg-surface">
          <EmptyState title="We could not load this order" body={q.error ? errorMessage(q.error) : undefined} action={<ButtonLink href="/account/orders">See your orders</ButtonLink>} />
        </div>
      </Container>
    );
  }

  const retry = async () => {
    setPaying(true);
    setPayMsg(null);
    try {
      const { intent } = await ordersApi.paymentIntent(o.id, o.source);
      const r = await payForOrder(o.id, intent, { name: (user?.displayName as string) ?? null, email: user?.email ?? null, contact: user?.phone ?? null }, `Order ${o.orderNumber}`);
      if (r.status === "paid") await q.refetch();
      else setPayMsg(r.status === "unconfirmed" ? "We could not confirm the payment yet. It will update here within a few minutes." : (r.status === "failed" ? r.message : r.message) ?? "Payment was not completed.");
    } catch (e) {
      setPayMsg(errorMessage(e, "Could not restart the payment."));
    } finally {
      setPaying(false);
    }
  };

  return (
    <Container className="py-6">
      <div className="mx-auto max-w-2xl space-y-3">
        <section className="rounded-lg bg-surface p-6 text-center">
          {unpaidOnline ? (
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-warn-ground text-warn">
              <Icon name="clock" size={30} />
            </span>
          ) : (
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok text-surface">
              <Icon name="check" size={30} strokeWidth={2.5} />
            </span>
          )}
          <h1 className="mt-3 text-2xl font-extrabold">{unpaidOnline ? "Payment pending" : "Order placed"}</h1>
          <p className="mt-1 text-[14px] text-ink-2">
            Order <span className="font-bold text-ink">{o.orderNumber}</span>, placed {placedOn(o)}
          </p>
          {o.delivery?.displayLabel ? <p className="mt-2 text-[15px] font-bold text-ok">{o.delivery.displayLabel}</p> : null}
          {o.payment?.label ? <p className="mt-1 text-[13px] text-ink-3">{o.payment.label}</p> : null}
          {o.isCod && o.canPayOnline && o.payOnlineAmount ? (
            <p className="mt-2 text-[13px] text-ink-2">
              Prefer to pay now? Pay {rupees(o.payOnlineAmount)} online from the order page
              {o.payOnlineSaves ? ` and save ${rupees(o.payOnlineSaves)}` : ""}.
            </p>
          ) : null}
          {unpaidOnline ? (
            <div className="mt-4">
              <p className="text-[14px] text-ink-2">Complete the payment to confirm this order.</p>
              {payMsg ? <p className="mt-2 text-[13px] text-bad">{payMsg}</p> : null}
              <Button size="lg" className="mt-3" onClick={retry} loading={paying}>
                Pay {rupees(o.totals.amountDue)}
              </Button>
            </div>
          ) : null}
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <ButtonLink href={`/account/orders/${o.id}${o.source === "usedbooks" ? "?source=usedbooks" : ""}`} variant={unpaidOnline ? "secondary" : "primary"}>
              Track this order
            </ButtonLink>
            <ButtonLink href="/shop" variant="secondary">
              Continue shopping
            </ButtonLink>
          </div>
        </section>

        <section className="rounded-lg bg-surface p-4">
          <h2 className="text-[15px] font-extrabold">{orderHeadline(o)}</h2>
          <OrderLines items={o.items} />
        </section>
        <div className="grid gap-3 sm:grid-cols-2">
          <section className="rounded-lg bg-surface p-4">
            <h2 className="mb-2 text-[15px] font-extrabold">Delivery address</h2>
            <AddressBlock a={o.shippingAddress} />
          </section>
          <section className="rounded-lg bg-surface p-4">
            <h2 className="mb-2 text-[15px] font-extrabold">Payment summary</h2>
            <OrderTotals o={o} />
          </section>
        </div>
      </div>
    </Container>
  );
}
