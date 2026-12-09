"use client";
/** /cart: one fast page like the app's ViewCartScreen. Signed in, every price
 *  is the server's (GET /cart lines, POST /orders/quote bill). Guests see their
 *  local lines with current catalogue prices and log in to see the bill. */
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart, MAX_LINE_QTY, type CartItemIssue, type LineSource } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { track } from "@/lib/analytics";
import { decodeEntities, img, rupees, toNumber } from "@/lib/format";
import type { ImageVersions, ProductDetail } from "@/lib/types";
import { Button, ButtonLink, EmptyState, IconTile, LargeTitle, Skeleton, kitStyles } from "@/components/checkout/kit";
import { NumberRoll, Stepper } from "@/components/checkout/kitClient";
import { Icon } from "@/components/ui/Icon";
import { Container } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { BillDetails, savingsOf } from "@/components/checkout/BillDetails";
import { CouponBox } from "@/components/checkout/CouponBox";
import { AddressChooser, AddressSummary, useSelectedAddress } from "@/components/checkout/AddressPicker";
import { DeliveryOptions, useDeliveryPromise } from "@/components/checkout/DeliveryOptions";
import { useCheckout, useQuote } from "@/components/checkout/checkoutState";
import { getCartRails } from "@/components/checkout/commerce";
import { CartRail } from "./CartRail";

interface ViewLine {
  key: string;
  productId: number;
  source: LineSource;
  title: string;
  slug: string;
  image: string | null;
  unitPrice: string | null;
  mrp: string | null;
  lineTotal: string | null;
  qty: number;
  max?: number;
  issue: CartItemIssue | null;
  store?: string;
}

const ISSUE_TEXT: Record<CartItemIssue, string> = {
  unavailable: "No longer available. Remove it to continue.",
  out_of_stock: "Out of stock. Remove it to continue.",
  insufficient_stock: "Only a few left. Lower the quantity to continue.",
};

export function CartPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const lines = useCart((s) => s.lines);
  const server = useCart((s) => s.server);
  const cartLoading = useCart((s) => s.loading);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const refresh = useCart((s) => s.refresh);
  const locPincode = useLocation((s) => s.pincode);
  const citySlug = useLocation((s) => s.citySlug);
  const { deliveryOption, couponCode, pay } = useCheckout();
  const { address, addresses, loading: addrLoading } = useSelectedAddress();
  const [chooser, setChooser] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const signedIn = hydrated && !!token;

  // Signed in: make sure the server cart is loaded once on this page
  useEffect(() => {
    if (!signedIn) return;
    refresh().catch((e) => setLoadError(errorMessage(e, "Could not load your cart.")));
  }, [signedIn, refresh]);

  // Guests: refresh the snapshot prices and stock from the public catalogue
  const guestSlugs = !signedIn ? lines.map((l) => l.product?.slug).filter((s): s is string => !!s) : [];
  const fresh = useQueries({
    queries: guestSlugs.map((slug) => ({
      queryKey: ["cart-product", slug, citySlug],
      queryFn: () => api<ProductDetail>(`/catalog/products/${encodeURIComponent(slug)}`, { query: { city: citySlug ?? undefined }, token: null }),
      staleTime: 60_000,
    })),
  });
  const freshBySlug = new Map<string, ProductDetail>();
  fresh.forEach((q, i) => q.data && freshBySlug.set(guestSlugs[i], q.data));

  const view: ViewLine[] = (() => {
    if (signedIn && server) {
      return server.items.map((i) => ({
        key: `${i.source ?? "kitabwalah"}-${i.id}`,
        productId: i.product.id,
        source: i.source ?? "kitabwalah",
        title: decodeEntities(i.product.title),
        slug: i.product.slug,
        image: img(i.product.primaryImage as ImageVersions | null, "thumbnail"),
        unitPrice: i.unitPrice,
        mrp: i.product.regularPrice,
        lineTotal: i.lineTotal,
        qty: i.quantity,
        max: i.product.stockQuantity > 0 ? i.product.stockQuantity : undefined,
        issue: i.issue,
        store: i.vendor?.storeName,
      }));
    }
    return lines.map((l) => {
      const f = l.product?.slug ? freshBySlug.get(l.product.slug) : undefined;
      const price = f ? (f.cityPrice ?? f.effectivePrice) : (l.product?.cityPrice ?? l.product?.effectivePrice ?? null);
      return {
        key: `${l.source ?? "kitabwalah"}-${l.productId}`,
        productId: l.productId,
        source: l.source ?? "kitabwalah",
        title: decodeEntities(f?.title ?? l.product?.title ?? "Item"),
        slug: l.product?.slug ?? "",
        image: img((f?.images?.find((x) => x.isPrimary)?.versions ?? l.product?.primaryImage) as ImageVersions | null, "thumbnail"),
        unitPrice: price,
        mrp: f?.regularPrice ?? l.product?.regularPrice ?? null,
        lineTotal: null,
        qty: l.quantity,
        max: f && f.stockQuantity > 0 ? f.stockQuantity : undefined,
        issue: f && !f.inStock ? ("out_of_stock" as const) : null,
      };
    });
  })();

  const productIds = view.map((v) => v.productId);
  const pincode = address?.pincode ?? (signedIn ? null : locPincode);
  const promise = useDeliveryPromise(pincode ?? locPincode, productIds);
  const quote = useQuote({ addressId: address?.id ?? null, deliveryOption, couponCode, pay });
  const rails = useQuery({
    queryKey: ["cart-rails", citySlug, address?.id, deliveryOption, server?.totalQuantity, server?.subtotal],
    queryFn: () => getCartRails({ city: citySlug ?? undefined, addressId: address?.id, deliveryOption }),
    enabled: signedIn && !!server && server.items.length > 0,
    staleTime: 60_000,
  });

  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current || !view.length) return;
    if (signedIn && !server) return;
    tracked.current = true;
    track("view_cart", {
      value: server ? toNumber(server.subtotal) : undefined,
      items: view.map((v) => ({ item_id: v.productId, item_name: v.title, quantity: v.qty, price: toNumber(v.unitPrice) })),
    });
  }, [view, signedIn, server]);

  const change = async (v: ViewLine, q: number) => {
    try {
      if (q <= 0) {
        await remove(v.productId, v.source);
        track("remove_from_cart", { items: [{ item_id: v.productId, item_name: v.title, quantity: v.qty, price: toNumber(v.unitPrice) }], value: toNumber(v.unitPrice) * v.qty });
      } else {
        await setQty(v.productId, q, v.source);
      }
    } catch (e) {
      toast.error(errorMessage(e, "Could not update your cart."));
    }
  };

  if (!hydrated) {
    return (
      <Container className="pb-12 pt-4">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <Skeleton className="h-10 w-40 rounded-md" />
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="h-20 rounded-lg" />
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="h-64 rounded-lg" />
          </div>
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <Skeleton className="h-72 rounded-lg lg:col-span-4" />
        </div>
      </Container>
    );
  }

  if (!view.length && !(signedIn && cartLoading && !server)) {
    return (
      <Container className="pb-12 pt-6">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <div className="rounded-2xl bg-surface">
          <EmptyState
            art={
              <span className="mb-6 grid h-28 w-28 place-items-center circle bg-brand-tint text-ink" aria-hidden>
                <Icon name="cart" size={52} strokeWidth={1.5} />
              </span>
            }
            title="Your cart is empty."
            body="Books, stationery and exam guides you add will show up here."
            action={
              signedIn ? (
                <ButtonLink href="/shop" size="lg">
                  Continue shopping
                </ButtonLink>
              ) : (
                <>
                  <Button size="lg" onClick={() => openLogin("Log in to see the cart you saved on the app.")}>
                    Log in
                  </Button>
                  <ButtonLink href="/shop" size="lg" variant="outline">
                    Continue shopping
                  </ButtonLink>
                </>
              )
            }
          />
        </div>
      </Container>
    );
  }

  const unavailable = signedIn && server ? server.unavailableItemCount : view.filter((v) => v.issue && v.issue !== "insufficient_stock").length;
  const mrpSavings = view.reduce((n, v) => (v.issue ? n : n + Math.max(0, toNumber(v.mrp) - toNumber(v.unitPrice)) * v.qty), 0);
  const q = quote.data;
  const saved = savingsOf(q, mrpSavings);
  const guestTotal = !signedIn ? view.reduce((n, v) => (v.issue ? n : n + toNumber(v.unitPrice) * v.qty), 0) : null;
  const totalShown = q ? q.summary.total : server?.subtotal ?? (guestTotal != null ? String(guestTotal) : null);

  // Free-delivery progress: the server's own gap (rails) or the quote's threshold
  const fd = (() => {
    const delivery = q?.summary.delivery;
    if (delivery?.freeDeliveryApplied) return { done: true, remaining: 0, progress: 1 };
    const threshold = toNumber(delivery?.freeThreshold ?? promise.data?.standard?.freeDeliveryAbove ?? null);
    const items = toNumber(q?.summary.itemsSubtotal ?? server?.subtotal ?? guestTotal ?? 0);
    if (!threshold) return null;
    const remaining = rails.data?.freeDelivery?.remaining ?? Math.max(0, Math.ceil(threshold - items));
    return { done: remaining <= 0, remaining, progress: Math.min(1, items / threshold) };
  })();

  const quoteError = quote.error ? errorMessage(quote.error) : null;
  const blocked = unavailable > 0 || (signedIn && (!!quoteError || quote.isFetching));

  const proceed = () => {
    if (!signedIn) {
      openLogin("Log in to place your order. Your cart stays as it is.");
      return;
    }
    if (!address) {
      setChooser(true);
      return;
    }
    router.push("/checkout");
  };

  const groups = (() => {
    const m = new Map<string, ViewLine[]>();
    for (const v of view) {
      const k = v.store ?? "";
      m.set(k, [...(m.get(k) ?? []), v]);
    }
    return [...m.entries()];
  })();

  const itemCount = view.reduce((n, v) => n + v.qty, 0);
  const ctaLabel = !signedIn ? "Log in to proceed" : !address ? "Add address to proceed" : "Proceed to checkout";

  return (
    <Container className="pb-32 pt-4 lg:pb-12">
      <LargeTitle title="Cart" meta={`${itemCount} ${itemCount === 1 ? "item" : "items"}`} />
      {loadError ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-bad-ground px-4 py-3 text-[14px] text-bad">
          {loadError}
          <Button size="sm" variant="outline" onClick={() => refresh().then(() => setLoadError(null), (e) => setLoadError(errorMessage(e)))}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-8">
          {signedIn ? (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <section className="rounded-lg bg-surface p-4">
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              {addrLoading ? <Skeleton className="h-12 rounded-md" /> : <AddressSummary address={address} onChange={() => setChooser(true)} />}
              {address ? (
                <div className="mt-4">
                  <DeliveryOptions promise={promise.data} quote={q} loading={promise.isLoading} />
                </div>
              ) : null}
            </section>
          ) : promise.data?.standard ? (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <section className="flex items-center gap-3 rounded-lg bg-surface px-4 py-3.5 text-[15px]">
              <IconTile icon="truck" tint="ok" />
              <span>
                <span className="font-semibold text-ok">{promise.data.standard.label}</span>
                <span className="text-ink-3"> to {locPincode}</span>
              </span>
            </section>
          ) : null}

          {fd ? (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <section className="rounded-lg bg-surface px-4 py-3.5">
              <div className="flex items-center gap-3">
                <IconTile icon="truck" tint={fd.done ? "ok" : "brand"} />
                <p className="min-w-0 flex-1 text-[15px] font-semibold text-ink">
                  {fd.done ? "You get free delivery on this order" : <>Add items worth <span className="tabular-nums">{rupees(fd.remaining)}</span> more for free delivery</>}
                </p>
              </div>
              <div className="ml-11 mt-2.5 h-1.5 overflow-hidden circle bg-surface-3" aria-hidden>
                <div className={fd.done ? "h-full circle bg-ok transition-[width] duration-300 ease-[var(--ease-out)]" : "h-full circle bg-brand transition-[width] duration-300 ease-[var(--ease-out)]"} style={{ width: `${Math.round(fd.progress * 100)}%` }} />
              </div>
            </section>
          ) : null}

          {groups.map(([store, items]) => (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <section key={store || "items"} className="overflow-hidden rounded-lg bg-surface">
              {store && groups.length > 1 ? (
                <h2 className="flex items-center gap-2 px-4 pb-1 pt-4 text-[17px] font-semibold text-ink">
                  <Icon name="store" size={18} className="text-ink-3" />
                  From {store}
                </h2>
              ) : null}
              <ul>
                {items.map((v) => {
                  const off = toNumber(v.mrp) > toNumber(v.unitPrice) && toNumber(v.unitPrice) > 0 ? Math.round(((toNumber(v.mrp) - toNumber(v.unitPrice)) / toNumber(v.mrp)) * 100) : 0;
                  return (
                    <li key={v.key} className="relative flex gap-4 p-4 [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-4 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line-soft">
                      <Link href={v.slug ? `/product/${v.slug}` : "#"} className="relative h-[100px] w-[76px] shrink-0 overflow-hidden rounded-sm bg-surface-2">
                        {v.image ? <Image src={v.image} alt="" fill sizes="76px" className="object-contain p-1.5" /> : <Icon name="book" size={28} className="absolute inset-0 m-auto text-ink-4" />}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={v.slug ? `/product/${v.slug}` : "#"} className="line-clamp-2 text-[15px] font-semibold leading-[20px] text-ink hover:underline">
                          {v.title}
                        </Link>
                        {v.source === "usedbooks" ? <span className="mt-1 inline-flex h-5 w-fit items-center rounded-xs bg-used-tint px-1.5 text-[11px] font-semibold text-used-deep">Used book</span> : null}
                        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px]">
                          {v.unitPrice != null ? <span className="font-display text-[17px] font-bold tabular-nums text-ink">{rupees(v.unitPrice)}</span> : null}
                          {off > 0 ? (
                            <>
                              <span className="tabular-nums text-ink-3 line-through">{rupees(v.mrp)}</span>
                              <span className="font-semibold text-ok">{off}% off</span>
                            </>
                          ) : null}
                        </div>
                        {v.issue ? <p className="mt-1 text-[13px] font-semibold text-bad">{ISSUE_TEXT[v.issue]}</p> : null}
                        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                          {v.issue === "unavailable" || v.issue === "out_of_stock" ? (
                            <Button size="sm" variant="danger" onClick={() => void change(v, 0)}>
                              <Icon name="trash" size={16} /> Remove
                            </Button>
                          ) : (
                            <Stepper qty={v.qty} max={v.max !== undefined ? Math.min(MAX_LINE_QTY, v.max) : MAX_LINE_QTY} label={v.title} onChange={(nq) => void change(v, nq)} />
                          )}
                          {v.lineTotal != null ? <p className="font-display text-[17px] font-bold tabular-nums text-ink">{rupees(v.lineTotal)}</p> : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {rails.data ? (
            <div className="space-y-4 pt-2">
              {rails.data.completeTheSet.length ? (
                <CartRail title="Complete your cart" note={rails.data.completeTheSet[0].reason} items={rails.data.completeTheSet.map((x) => x.product)} />
              ) : null}
              {rails.data.freeDelivery ? <CartRail title={`Add ${rupees(rails.data.freeDelivery.remaining)} more for free delivery`} items={rails.data.freeDelivery.items} /> : null}
              <CartRail title="You might also need" items={rails.data.forYou} />
              <CartRail title="Bestsellers" items={rails.data.bestsellers} />
              <CartRail title="Under ₹199" items={rails.data.under199} />
            </div>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[124px] lg:col-span-4 lg:self-start">
          {signedIn ? <CouponBox quote={q} enabled={!!address} /> : null}
          <BillDetails
            quote={q}
            cartSubtotal={server?.subtotal ?? (guestTotal != null ? String(guestTotal) : null)}
            pendingReason={!signedIn ? "Log in to see" : !address ? "Add address to see" : quote.isFetching ? "Calculating" : null}
            error={quoteError}
            loading={quote.isFetching}
          />
          {saved > 0 ? <SavingsRow amount={saved} /> : null}
          <div className="hidden lg:block">
            <Button size="lg" glow className="w-full" onClick={proceed} disabled={signedIn && blocked && !!address}>
              {ctaLabel}
            </Button>
            {unavailable > 0 ? <p className="mt-2 text-[13px] text-bad">Remove the unavailable items to continue.</p> : null}
          </div>
          <p className="px-1 text-[13px] leading-[19px] text-ink-3">
            <span className="font-semibold text-ink-2">Cancellation policy:</span> Orders can be cancelled free of charge until they are shipped. If you have already paid, the full amount is refunded to your
            Kitabwalah wallet instantly, or to your original payment method in 5 to 7 working days.
          </p>
        </aside>
      </div>

      {/* slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover) */}
      <div className={`material-bar fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(15,23,42,.08)] px-4 pt-3 shadow-[0_-4px_16px_rgba(15,23,42,.08)] lg:hidden ${kitStyles.barIn}`} style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display text-[18px] font-bold text-ink">{totalShown != null ? <NumberRoll value={toNumber(totalShown)} display={rupees(totalShown)} /> : "..."}</p>
            <p className="text-[13px] text-ink-3">{q ? "To pay" : signedIn ? "Item total" : "Item total, before delivery"}</p>
          </div>
          <Button size="lg" onClick={proceed} disabled={signedIn && blocked && !!address} className="h-12 min-w-[160px]">
            {!signedIn ? "Log in to proceed" : !address ? "Add address" : "Checkout"}
          </Button>
        </div>
      </div>

      {chooser ? <AddressChooser open onClose={() => setChooser(false)} addresses={addresses} selectedId={address?.id ?? null} /> : null}
    </Container>
  );
}

/** "You save ₹N": the cart's authored moment, the number rolls and the tint flashes on change. */
function SavingsRow({ amount }: { amount: number }) {
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <p key={amount} className={`flex items-center gap-3 rounded-lg bg-ok-ground px-4 py-3.5 text-[15px] font-semibold text-ok ${kitStyles.flash}`}>
      <Icon name="tag" size={20} />
      <span>
        You save <NumberRoll value={amount} display={rupees(amount)} /> on this order
      </span>
    </p>
  );
}
