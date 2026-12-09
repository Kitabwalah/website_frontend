"use client";
/** /checkout: address, delivery option, payment, place order. Mirrors the
 *  app's cart + SelectPaymentMethod flow on one page:
 *   POST /orders/quote prices every choice (nothing is computed here),
 *   POST /orders (Idempotency-Key header, one key per submission, reused on
 *   retries) places it, Razorpay opens with the server's gateway order and
 *   POST /payments/verify confirms it (webhook poll as fallback). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useHydrated } from "@/lib/useHydrated";
import { track } from "@/lib/analytics";
import { cn, decodeEntities, img, rupees, toNumber } from "@/lib/format";
import type { ImageVersions } from "@/lib/types";
import { newIdempotencyKey, payForOrder, type OrderPayOutcome } from "@/lib/payments";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { BillDetails } from "./BillDetails";
import { CouponBox } from "./CouponBox";
import { AddressChooser, AddressSummary, useSelectedAddress } from "./AddressPicker";
import { DeliveryOptions, useDeliveryPromise } from "./DeliveryOptions";
import { payToBackend, useCheckout, useQuote, type PayChoice } from "./checkoutState";
import { codUnavailableReason, ordersApi } from "./commerce";

interface PaymentMethodsView {
  gateways: { gateway: string; available: boolean; reason: string | null }[];
}

export function CheckoutPage() {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);

  if (!hydrated) {
    return (
      <Container className="py-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-4 h-72 rounded-lg" />
      </Container>
    );
  }
  if (!token) {
    return (
      <Container className="py-6">
        <div className="mx-auto max-w-lg rounded-lg bg-surface">
          <EmptyState
            icon={<Icon name="user" size={44} />}
            title="Log in to check out"
            body="Use the same mobile number as the Kitabwalah app. Your cart moves with you."
            action={
              <Button size="lg" onClick={() => openLogin("Log in to place your order.")}>
                Log in
              </Button>
            }
          />
        </div>
      </Container>
    );
  }
  return <Checkout />;
}

type Failure = { orderId: number; orderNumber: string; message: string; expiresInMinutes?: number };

function Checkout() {
  const router = useRouter();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const server = useCart((s) => s.server);
  const cartLoading = useCart((s) => s.loading);
  const refreshCart = useCart((s) => s.refresh);
  const { deliveryOption, couponCode, pay, set } = useCheckout();
  const { address, addresses, loading: addrLoading } = useSelectedAddress();
  const [chooser, setChooser] = useState(false);
  const [note, setNote] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);

  const [cartTried, setCartTried] = useState(false);
  useEffect(() => {
    refreshCart()
      .catch(() => undefined)
      .finally(() => setCartTried(true));
  }, [refreshCart]);

  const productIds = useMemo(() => server?.items.map((i) => i.product.id) ?? [], [server]);
  const promise = useDeliveryPromise(address?.pincode, productIds);
  const quote = useQuote({ addressId: address?.id ?? null, deliveryOption, couponCode, pay });
  const q = quote.data;
  const methods = useQuery({ queryKey: ["payment-methods"], queryFn: () => api<PaymentMethodsView>("/payments/methods"), staleTime: 5 * 60_000 });
  const razorpayOk = methods.data ? methods.data.gateways.some((g) => g.gateway === "razorpay" && g.available) : true;

  // GA: begin_checkout once, then shipping / payment info as they are chosen
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !server?.items.length) return;
    begun.current = true;
    track("begin_checkout", {
      value: toNumber(server.subtotal),
      coupon: couponCode ?? undefined,
      items: server.items.map((i) => ({ item_id: i.product.id, item_name: i.product.title, quantity: i.quantity, price: toNumber(i.unitPrice) })),
    });
  }, [server, couponCode]);
  const shipTracked = useRef<string | null>(null);
  const subtotal = server?.subtotal;
  useEffect(() => {
    const k = address ? `${address.id}-${deliveryOption}` : null;
    if (!k || shipTracked.current === k) return;
    shipTracked.current = k;
    track("add_shipping_info", { shipping_tier: deliveryOption, value: subtotal ? toNumber(subtotal) : undefined });
  }, [address, deliveryOption, subtotal]);

  // A new submission key whenever what would be placed changes; retries reuse it
  const signature = JSON.stringify([address?.id, deliveryOption, couponCode, pay, server?.items.map((i) => [i.id, i.quantity])]);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);
  const keyFor = () => {
    if (!keyRef.current || keyRef.current.sig !== signature) keyRef.current = { sig: signature, key: newIdempotencyKey() };
    return keyRef.current.key;
  };

  const choosePay = (p: PayChoice) => {
    set({ pay: p });
    track("add_payment_info", { payment_type: p, value: q ? toNumber(q.summary.total) : undefined });
  };

  const prefill = { name: (user?.displayName as string) ?? user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null };

  const finishPayment = async (orderId: number, orderNumber: string, outcome: OrderPayOutcome, expiresInMinutes?: number) => {
    if (outcome.status === "paid") {
      void qc.invalidateQueries({ queryKey: ["orders"] });
      router.push(`/order/${orderId}/success`);
      return;
    }
    const message =
      outcome.status === "unconfirmed"
        ? "We could not confirm your payment yet. If money was debited it will reflect on the order within a few minutes."
        : outcome.status === "failed"
          ? outcome.message
          : outcome.message ?? "Payment was not completed.";
    setFailure({ orderId, orderNumber, message, expiresInMinutes });
  };

  const place = async () => {
    if (!address || !pay || !q || placing) return;
    setPlacing(true);
    setPlaceError(null);
    setFailure(null);
    try {
      const auto = !couponCode && q.summary.coupon?.applied && q.summary.coupon.autoApplied ? q.summary.coupon.code : undefined;
      const placed = await ordersApi.place(
        {
          deliveryAddressId: address.id,
          ...payToBackend(pay),
          couponCode: couponCode ?? undefined,
          autoCouponCode: auto,
          deliveryOption,
          customerNote: note.trim() || undefined,
          contactPhone: !user?.phone && /^[6-9]\d{9}$/.test(contactPhone) ? contactPhone : undefined,
        },
        keyFor(),
      );
      void refreshCart().catch(() => undefined);
      const o = placed.order;
      if (!placed.payment) {
        router.push(`/order/${o.id}/success`);
        return;
      }
      const outcome = await payForOrder(o.id, placed.payment, prefill, `Order ${o.orderNumber}`);
      await finishPayment(o.id, o.orderNumber, outcome, placed.expiresInMinutes);
    } catch (e) {
      const code = e instanceof ApiError ? (e.body as { error?: string } | null)?.error : null;
      if (code === "AUTO_COUPON_UNAVAILABLE") {
        toast.info("An offer on your cart has ended. Check the new total and place the order again.");
        void quote.refetch();
      } else if (code === "PARTIAL_COD_UNAVAILABLE") {
        set({ pay: null });
      }
      setPlaceError(errorMessage(e, "Could not place your order. Please try again."));
    } finally {
      setPlacing(false);
    }
  };

  const retryPayment = async () => {
    if (!failure) return;
    setPlacing(true);
    try {
      const { intent, expiresInMinutes } = await ordersApi.paymentIntent(failure.orderId);
      const outcome = await payForOrder(failure.orderId, intent, prefill, `Order ${failure.orderNumber}`);
      await finishPayment(failure.orderId, failure.orderNumber, outcome, expiresInMinutes);
    } catch (e) {
      setFailure({ ...failure, message: errorMessage(e, "Could not restart the payment.") });
    } finally {
      setPlacing(false);
    }
  };

  if (failure) {
    return (
      <Container className="py-6">
        <div className="mx-auto max-w-lg rounded-lg bg-surface p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-warn-ground text-warn">
            <Icon name="info" size={26} />
          </span>
          <h1 className="mt-3 text-xl font-extrabold">Payment not completed</h1>
          <p className="mt-1 text-[14px] text-ink-2">
            Order {failure.orderNumber} is waiting for payment. {failure.message}
          </p>
          {failure.expiresInMinutes ? <p className="mt-1 text-[13px] text-ink-3">We hold it for {failure.expiresInMinutes} minutes, then it is cancelled automatically.</p> : null}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button size="lg" onClick={retryPayment} loading={placing}>
              Try payment again
            </Button>
            <ButtonLink href={`/account/orders/${failure.orderId}`} variant="secondary" size="lg">
              View order
            </ButtonLink>
          </div>
        </div>
      </Container>
    );
  }

  if (!server) {
    return (
      <Container className="py-6">
        {cartLoading || !cartTried ? (
          <Skeleton className="h-72 rounded-lg" />
        ) : (
          <div className="mx-auto max-w-lg rounded-lg bg-surface">
            <EmptyState
              title="We could not load your cart"
              body="Check your connection and try again."
              action={
                <Button onClick={() => void refreshCart().catch(() => toast.error("Still could not load your cart."))}>
                  Try again
                </Button>
              }
            />
          </div>
        )}
      </Container>
    );
  }
  if (server.items.length === 0) {
    return (
      <Container className="py-6">
        <div className="rounded-lg bg-surface">
          <EmptyState title="Your cart is empty" body="Add something to your cart to check out." action={<ButtonLink href="/shop">Shop books</ButtonLink>} />
        </div>
      </Container>
    );
  }

  const policy = q?.destination.payment;
  const codReason = codUnavailableReason(q) ?? (policy?.mode === "prepaid_only" ? policy.reason ?? "This order can only be paid online." : null);
  const partial = policy?.mode === "partial_cod" ? policy.partialCod : policy?.splitCod?.available ? policy.splitCod : null;
  const walletBalance = q ? toNumber(q.summary.wallet.balance) : 0;
  const walletShort = q && pay === "wallet" && q.payment.blockedReason === "wallet_insufficient";
  const quoteError = quote.error ? errorMessage(quote.error) : null;
  const unavailable = server?.unavailableItemCount ?? 0;
  const ready = !!address && !!pay && !!q && !quote.isFetching && !quoteError && !walletShort && unavailable === 0 && !q.summary.unavailableVendors.length;
  const amountNow = q ? (q.payment.partialCod?.advance ?? q.payment.amountToCollect) : null;
  const ctaLabel = !pay
    ? "Choose a payment method"
    : pay === "cod" || (q && !q.payment.requiresOnlinePayment)
      ? "Place order"
      : amountNow
        ? `Pay ${rupees(amountNow)}`
        : "Pay and place order";

  const payRows: { key: PayChoice; title: string; sub: string; disabled?: string | null; extra?: React.ReactNode }[] = [
    { key: "online", title: "Pay online", sub: "UPI, cards, netbanking and wallets through Razorpay", disabled: razorpayOk ? null : "Online payment is not available right now." },
    ...(partial
      ? [
          {
            key: "partial_cod" as const,
            title: "Part online, rest cash on delivery",
            sub: partial.provisional
              ? `Pay about ${rupees(partial.advance)} now, the rest at the door`
              : `Pay ${rupees(partial.advance)} now, ${rupees(partial.due)} at the door`,
            disabled: "available" in partial && partial.available === false ? partial.unavailableReason ?? "Not available for this order." : razorpayOk ? null : "Online payment is not available right now.",
          },
        ]
      : []),
    { key: "cod", title: "Cash on delivery", sub: q && toNumber(q.summary.codChargeIfCod) > 0 ? `A ${rupees(q.summary.codChargeIfCod)} cash on delivery charge applies` : "Pay when the order arrives", disabled: codReason },
    {
      key: "wallet",
      title: "Kitabwalah wallet",
      sub: q ? `Balance ${rupees(q.summary.wallet.balance)}` : "Pay from your wallet balance",
      disabled: q && walletBalance <= 0 ? "Your wallet is empty." : null,
    },
  ];

  return (
    <Container className="pb-28 pt-4 lg:pb-10">
      <div className="flex items-center gap-2 text-[13px] text-ink-3">
        <Link href="/cart" className="hover:underline">
          Cart
        </Link>
        <Icon name="chevronRight" size={14} />
        <span className="font-semibold text-ink">Checkout</span>
      </div>
      <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">Checkout</h1>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <Step n={1} title="Delivery address" done={!!address}>
            {addrLoading ? <Skeleton className="h-12" /> : <AddressSummary address={address} onChange={() => setChooser(true)} />}
          </Step>

          <Step n={2} title="Delivery option" done={!!address && !!promise.data?.deliverable}>
            {address ? <DeliveryOptions promise={promise.data} quote={q} loading={promise.isLoading} /> : <p className="text-[13px] text-ink-3">Choose an address first.</p>}
          </Step>

          <Step n={3} title="Payment method" done={!!pay}>
            <div role="radiogroup" aria-label="Payment method" className="space-y-2">
              {payRows.map((r) => {
                const on = pay === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-disabled={!!r.disabled}
                    disabled={!!r.disabled}
                    onClick={() => choosePay(r.key)}
                    className={cn("flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left", on ? "border-ink" : "border-line hover:border-ink-3", r.disabled && "cursor-not-allowed bg-surface-2 opacity-70 hover:border-line")}
                  >
                    <span className={cn("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2", on ? "border-ink" : "border-line-strong")} aria-hidden>
                      {on ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold text-ink">{r.title}</span>
                      <span className="block text-[13px] text-ink-3">{r.disabled ?? r.sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {walletShort ? (
              <p className="mt-2 rounded-md bg-warn-ground px-3 py-2 text-[13px] text-warn">
                {q?.payment.message ?? "Your wallet balance does not cover this order."}{" "}
                <Link href="/account/wallet" className="font-semibold underline">
                  Add money
                </Link>
              </p>
            ) : null}
            <GiftCardRedeem onRedeemed={() => void quote.refetch()} />
          </Step>

          <Step n={4} title={`Items (${server?.totalQuantity ?? 0})`} done>
            <ul className="divide-y divide-line">
              {server?.items.map((i) => {
                const src = img(i.product.primaryImage as ImageVersions | null, "thumbnail");
                return (
                  <li key={`${i.source}-${i.id}`} className="flex items-center gap-3 py-2">
                    <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-sm bg-surface-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {src ? <img src={src} alt="" className="h-full w-full object-contain" /> : null}
                    </span>
                    <span className="min-w-0 flex-1 text-[13px]">
                      <span className="line-clamp-1 font-semibold text-ink">{decodeEntities(i.product.title)}</span>
                      <span className={cn("text-ink-3", !i.isAvailable && "font-semibold text-bad")}>{i.isAvailable ? `Qty ${i.quantity}` : "Unavailable: remove it in your cart"}</span>
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums">{rupees(i.lineTotal)}</span>
                  </li>
                );
              })}
            </ul>
            {q?.summary.unavailableVendors.map((v) => (
              <p key={v.vendorId} className="mt-2 rounded-md bg-warn-ground px-3 py-2 text-[13px] text-warn">
                {v.message}
              </p>
            ))}
            <label className="mt-3 block">
              <span className="mb-1 block text-[13px] font-semibold text-ink-2">Note for the shop (optional)</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} rows={2} className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-[14px] outline-none focus:border-ink-2" />
            </label>
            {!user?.phone ? (
              <label className="mt-3 block">
                <span className="mb-1 block text-[13px] font-semibold text-ink-2">Mobile number for order updates (optional)</span>
                <input
                  inputMode="numeric"
                  maxLength={10}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, ""))}
                  className="h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-[15px] outline-none focus:border-ink-2"
                />
              </label>
            ) : null}
          </Step>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-[124px] lg:self-start">
          <CouponBox quote={q} enabled={!!address} />
          <BillDetails quote={q} cartSubtotal={server?.subtotal} pendingReason={!address ? "Add address to see" : "Calculating..."} error={quoteError} loading={quote.isFetching} showPayable />
          {placeError ? <p className="rounded-md bg-bad-ground px-3 py-2 text-[13px] text-bad">{placeError}</p> : null}
          <div className="hidden lg:block">
            <Button size="lg" className="w-full" onClick={place} disabled={!ready} loading={placing}>
              {ctaLabel}
            </Button>
            <p className="mt-2 text-center text-[12px] text-ink-3">
              By placing the order you agree to our{" "}
              <Link href="/pages/terms-and-conditions" className="underline">
                terms
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-3 py-2.5 lg:hidden">
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-extrabold tabular-nums">{q ? rupees(q.summary.total) : "..."}</p>
            <p className="text-[11px] text-ink-3">Grand total</p>
          </div>
          <Button size="lg" onClick={place} disabled={!ready} loading={placing} className="min-w-[180px]">
            {ctaLabel}
          </Button>
        </div>
      </div>

      {chooser ? <AddressChooser open onClose={() => setChooser(false)} addresses={addresses} selectedId={address?.id ?? null} /> : null}
    </Container>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section className="rounded-lg bg-surface p-4">
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-extrabold">
        <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[12px]", done ? "bg-ok text-surface" : "bg-surface-2 text-ink-2")} aria-hidden>
          {done ? <Icon name="check" size={14} strokeWidth={2.5} /> : n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Gift cards are spent through the wallet: redeem the code (POST /gift-cards/redeem), then pay by wallet. */
function GiftCardRedeem({ onRedeemed }: { onRedeemed: () => void }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const norm = code.replace(/[^0-9a-zA-Z]/g, "").toUpperCase();

  const redeem = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ amount: string; walletBalance: string; alreadyRedeemed: boolean }>("/gift-cards/redeem", { method: "POST", body: { code: norm, idempotencyKey: newIdempotencyKey() } });
      setMsg({ ok: true, text: r.alreadyRedeemed ? `Already added. Wallet balance ${rupees(r.walletBalance)}.` : `${rupees(r.amount)} added to your wallet. Balance ${rupees(r.walletBalance)}.` });
      setCode("");
      onRedeemed();
    } catch (e) {
      setMsg({ ok: false, text: errorMessage(e, "Could not redeem this gift card.") });
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-ink-2 underline underline-offset-2">
        <Icon name="gift" size={16} /> Have a gift card? Add it to your wallet
      </button>
    );
  }
  return (
    <div className="mt-3 rounded-md bg-surface-2 p-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (norm.length >= 6) void redeem();
        }}
      >
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Gift card code" aria-label="Gift card code" maxLength={48} className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[14px] uppercase outline-none focus:border-ink-2" />
        <Button type="submit" variant="secondary" loading={busy} disabled={norm.length < 6}>
          Redeem
        </Button>
      </form>
      {msg ? <p className={cn("mt-2 text-[13px]", msg.ok ? "text-ok" : "text-bad")}>{msg.text}</p> : <p className="mt-2 text-[12px] text-ink-3">The amount goes to your Kitabwalah wallet. Then choose wallet to pay.</p>}
    </div>
  );
}
