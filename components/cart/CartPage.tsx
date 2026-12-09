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
import { useCart, type CartItemIssue, type LineSource } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { track } from "@/lib/analytics";
import { decodeEntities, img, rupees, toNumber } from "@/lib/format";
import type { ImageVersions, ProductDetail } from "@/lib/types";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { BillDetails, savingsOf } from "@/components/checkout/BillDetails";
import { CouponBox } from "@/components/checkout/CouponBox";
import { AddressChooser, AddressSummary, useSelectedAddress } from "@/components/checkout/AddressPicker";
import { DeliveryOptions, useDeliveryPromise } from "@/components/checkout/DeliveryOptions";
import { useCheckout, useQuote } from "@/components/checkout/checkoutState";
import { getCartRails } from "@/components/checkout/commerce";
import { QtyStepper } from "./QtyStepper";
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
      <Container className="py-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-64 rounded-lg" />
      </Container>
    );
  }

  if (!view.length && !(signedIn && cartLoading && !server)) {
    return (
      <Container className="py-6">
        <div className="rounded-lg bg-surface">
          <EmptyState
            icon={<Icon name="cart" size={48} />}
            title="Your cart is empty"
            body="Books, stationery and exam guides you add will show up here."
            action={
              <ButtonLink href="/shop" size="lg">
                Shop books
              </ButtonLink>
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

  return (
    <Container className="pb-28 pt-4 lg:pb-10">
      <h1 className="text-xl font-extrabold sm:text-2xl">
        Cart <span className="text-[15px] font-semibold text-ink-3">({view.reduce((n, v) => n + v.qty, 0)} items)</span>
      </h1>
      {loadError ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-bad-ground px-3 py-2 text-[13px] text-bad">
          {loadError}
          <Button size="sm" variant="secondary" onClick={() => refresh().then(() => setLoadError(null), (e) => setLoadError(errorMessage(e)))}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          {signedIn ? (
            <section className="rounded-lg bg-surface p-4">
              {addrLoading ? <Skeleton className="h-10" /> : <AddressSummary address={address} onChange={() => setChooser(true)} />}
              {address ? (
                <div className="mt-3">
                  <DeliveryOptions promise={promise.data} quote={q} loading={promise.isLoading} />
                </div>
              ) : null}
            </section>
          ) : promise.data?.standard ? (
            <section className="flex items-center gap-3 rounded-lg bg-surface p-4 text-[14px]">
              <Icon name="truck" size={20} className="text-ok" />
              <span>
                <span className="font-bold text-ok">{promise.data.standard.label}</span>
                <span className="text-ink-3"> to {locPincode}</span>
              </span>
            </section>
          ) : null}

          {fd ? (
            <section className="rounded-lg bg-surface px-4 py-3">
              <p className="text-[13px] font-semibold text-ink">
                {fd.done ? "You get free delivery on this order" : `Add items worth ${rupees(fd.remaining)} more for free delivery`}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <div className="h-full rounded-full bg-ok transition-[width] duration-300 ease-[var(--ease-out)]" style={{ width: `${Math.round(fd.progress * 100)}%` }} />
              </div>
            </section>
          ) : null}

          {groups.map(([store, items]) => (
            <section key={store || "items"} className="rounded-lg bg-surface">
              {store && groups.length > 1 ? <h2 className="border-b border-line px-4 py-2.5 text-[13px] font-bold text-ink-2">Shipped by {store}</h2> : null}
              <ul className="divide-y divide-line">
                {items.map((v) => (
                  <li key={v.key} className="flex gap-3 p-4">
                    <Link href={v.slug ? `/product/${v.slug}` : "#"} className="relative h-[84px] w-[64px] shrink-0 overflow-hidden rounded-sm bg-surface-2">
                      {v.image ? <Image src={v.image} alt="" fill sizes="64px" className="object-contain p-1" /> : <Icon name="book" size={28} className="absolute inset-0 m-auto text-ink-4" />}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={v.slug ? `/product/${v.slug}` : "#"} className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink hover:underline">
                        {v.title}
                      </Link>
                      {v.source === "usedbooks" ? <span className="mt-1 inline-block rounded-sm bg-surface-2 px-1.5 text-[11px] font-semibold text-ink-3">Used book</span> : null}
                      <div className="mt-1 flex items-baseline gap-2 text-[13px]">
                        {v.unitPrice != null ? <span className="font-bold tabular-nums text-ink">{rupees(v.unitPrice)}</span> : null}
                        {toNumber(v.mrp) > toNumber(v.unitPrice) ? <span className="tabular-nums text-ink-4 line-through">{rupees(v.mrp)}</span> : null}
                      </div>
                      {v.issue ? <p className="mt-1 text-[12px] font-semibold text-bad">{ISSUE_TEXT[v.issue]}</p> : null}
                      <div className="mt-2 flex items-center gap-3">
                        {v.issue === "unavailable" || v.issue === "out_of_stock" ? null : <QtyStepper qty={v.qty} max={v.max} label={v.title} onChange={(n) => void change(v, n)} />}
                        <button type="button" onClick={() => void change(v, 0)} className="text-[13px] font-semibold text-ink-3 hover:text-bad">
                          Remove
                        </button>
                      </div>
                    </div>
                    {v.lineTotal != null ? <p className="shrink-0 text-[14px] font-bold tabular-nums">{rupees(v.lineTotal)}</p> : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {rails.data ? (
            <>
              {rails.data.completeTheSet.length ? (
                <CartRail title="Complete your cart" note={rails.data.completeTheSet[0].reason} items={rails.data.completeTheSet.map((x) => x.product)} />
              ) : null}
              {rails.data.freeDelivery ? <CartRail title={`Add ${rupees(rails.data.freeDelivery.remaining)} more for free delivery`} items={rails.data.freeDelivery.items} /> : null}
              <CartRail title="You might also need" items={rails.data.forYou} />
              <CartRail title="Bestsellers" items={rails.data.bestsellers} />
              <CartRail title="Under ₹199" items={rails.data.under199} />
            </>
          ) : null}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-[124px] lg:self-start">
          {signedIn ? <CouponBox quote={q} enabled={!!address} /> : null}
          <BillDetails
            quote={q}
            cartSubtotal={server?.subtotal ?? (guestTotal != null ? String(guestTotal) : null)}
            pendingReason={!signedIn ? "Log in to see" : !address ? "Add address to see" : quote.isFetching ? "Calculating..." : null}
            error={quoteError}
            loading={quote.isFetching}
          />
          {saved > 0 ? (
            <p className="flex items-center gap-2 rounded-lg bg-ok-ground px-4 py-3 text-[13px] font-semibold text-ok">
              <Icon name="shield" size={18} />
              You save {rupees(saved)} on this order
            </p>
          ) : null}
          <div className="hidden lg:block">
            <Button size="lg" className="w-full" onClick={proceed} disabled={signedIn && blocked && !!address}>
              {!signedIn ? "Log in to proceed" : !address ? "Add address to proceed" : "Proceed to checkout"}
            </Button>
            {unavailable > 0 ? <p className="mt-2 text-[12px] text-bad">Remove the unavailable items to continue.</p> : null}
          </div>
          <p className="px-1 text-[12px] leading-relaxed text-ink-3">
            <span className="font-semibold text-ink-2">Cancellation policy:</span> Orders can be cancelled free of charge until they are shipped. If you have already paid, the full amount is refunded to your
            Kitabwalah wallet instantly, or to your original payment method in 5 to 7 working days.
          </p>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-3 py-2.5 lg:hidden">
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-extrabold tabular-nums">{totalShown != null ? rupees(totalShown) : "..."}</p>
            <p className="text-[11px] text-ink-3">{q ? "Total" : signedIn ? "Item total" : "Item total, before delivery"}</p>
          </div>
          <Button size="lg" onClick={proceed} disabled={signedIn && blocked && !!address} className="min-w-[170px]">
            {!signedIn ? "Log in to proceed" : !address ? "Add address" : "Proceed"}
          </Button>
        </div>
      </div>

      {chooser ? <AddressChooser open onClose={() => setChooser(false)} addresses={addresses} selectedId={address?.id ?? null} /> : null}
    </Container>
  );
}
