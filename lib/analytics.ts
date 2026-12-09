"use client";
/**
 * Tracking. GA4 e-commerce events in the browser (when NEXT_PUBLIC_GA_ID is
 * set), each one also forwarded to our own first-party log (lib/track.ts).
 * The backend's search analytics (searchId + click positions, backend
 * docs/SEARCH_ANALYTICS.md) is called by the search page directly.
 *
 * Use the typed helpers below from pages; `track()` stays for custom events.
 * GA4 recommended schema: view_item_list, select_item, view_item,
 * add_to_cart, remove_from_cart, view_cart, begin_checkout,
 * add_shipping_info, add_payment_info, purchase, search, login, sign_up,
 * generate_lead. Old callers that pass item_id/item_name at the top level are
 * wrapped into `items` here so GA4 reports still count them.
 */
import { trackEvent, type TrackProps } from "./track";
import { toNumber } from "./format";

type Params = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

export interface GaItem {
  item_id: number | string;
  item_name: string;
  price?: number;
  quantity?: number;
  index?: number;
  item_category?: string;
  item_brand?: string;
  item_list_name?: string;
  item_variant?: string;
}

/** Anything product-shaped: a ProductCard, a cart line, an order line. */
export interface ProductLike {
  id: number | string;
  title: string;
  cityPrice?: string | number | null;
  effectivePrice?: string | number | null;
  price?: string | number | null;
  author?: string | null;
  categories?: { name: string }[] | null;
  category?: string | null;
}

export function toItem(p: ProductLike, extra: Partial<GaItem> = {}): GaItem {
  const price = toNumber(p.price ?? p.cityPrice ?? p.effectivePrice);
  return {
    item_id: p.id,
    item_name: p.title,
    ...(price ? { price } : {}),
    ...(p.category || p.categories?.[0]?.name ? { item_category: p.category ?? p.categories?.[0]?.name } : {}),
    ...(p.author ? { item_brand: p.author } : {}),
    ...extra,
  };
}

const sum = (items: GaItem[]) => Math.round(items.reduce((s, i) => s + (i.price ?? 0) * (i.quantity ?? 1), 0) * 100) / 100;

/** Wrap legacy top-level item fields into GA4's `items` array. */
function normalise(params: Params): Params {
  if (params.items || params.item_id === undefined) return params;
  const { item_id, item_name, price, quantity, index, item_category, ...rest } = params;
  const item: Params = { item_id, item_name, price: price ?? rest.value, quantity, index, item_category };
  return { ...rest, items: [item] };
}

/** Small, flat copy of the params for the first-party log. */
function flat(params: Params): TrackProps {
  const out: TrackProps = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === null || ["string", "number", "boolean"].includes(typeof v)) out[k] = v as string | number | boolean | null;
  }
  const items = params.items as GaItem[] | undefined;
  if (Array.isArray(items) && items.length) {
    out.items = items.length;
    out.item_ids = items.slice(0, 20).map((i) => i.item_id).join(",");
    if (items.length === 1) out.item_name = items[0].item_name;
  }
  return out;
}

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  const p = normalise(params);
  try {
    window.gtag?.("event", event, { currency: "INR", ...p });
  } catch {
    /* analytics must never break the page */
  }
  trackEvent(event, flat(p));
  if (process.env.NODE_ENV !== "production") console.debug("[track]", event, p);
}

/* ---------------- Typed helpers (GA4 e-commerce) ---------------- */

/** A list of products came into view: category page, search results, a home rail. Call once per list render. */
export function trackViewItemList(listName: string, products: ProductLike[]) {
  if (!products.length) return;
  track("view_item_list", { item_list_name: listName, items: products.slice(0, 30).map((p, i) => toItem(p, { index: i, item_list_name: listName })) });
}

/** A product in a list was opened. `index` is its 0-based position. */
export function trackSelectItem(listName: string, product: ProductLike, index: number) {
  track("select_item", { item_list_name: listName, items: [toItem(product, { index, item_list_name: listName })] });
}

export function trackViewItem(product: ProductLike) {
  const item = toItem(product);
  track("view_item", { value: item.price, items: [item] });
}

export function trackAddToCart(product: ProductLike, quantity = 1) {
  const item = toItem(product, { quantity });
  track("add_to_cart", { value: sum([item]), items: [item] });
}

export function trackRemoveFromCart(product: ProductLike, quantity = 1) {
  const item = toItem(product, { quantity });
  track("remove_from_cart", { value: sum([item]), items: [item] });
}

export function trackViewCart(lines: { product: ProductLike; quantity: number }[], value?: number) {
  const items = lines.map((l) => toItem(l.product, { quantity: l.quantity }));
  track("view_cart", { value: value ?? sum(items), items });
}

export function trackBeginCheckout(lines: { product: ProductLike; quantity: number }[], value?: number, coupon?: string) {
  const items = lines.map((l) => toItem(l.product, { quantity: l.quantity }));
  track("begin_checkout", { value: value ?? sum(items), coupon, items });
}

export function trackAddShippingInfo(shippingTier: string, value?: number) {
  track("add_shipping_info", { shipping_tier: shippingTier, value });
}

export function trackAddPaymentInfo(paymentType: string, value?: number) {
  track("add_payment_info", { payment_type: paymentType, value });
}

export function trackPurchase(order: { transactionId: string; value: number; tax?: number; shipping?: number; coupon?: string; paymentType?: string; lines: { product: ProductLike; quantity: number }[] }) {
  track("purchase", {
    transaction_id: order.transactionId,
    value: order.value,
    tax: order.tax,
    shipping: order.shipping,
    coupon: order.coupon,
    payment_type: order.paymentType,
    items: order.lines.map((l) => toItem(l.product, { quantity: l.quantity })),
  });
}

/** A search ran. `results` (total hits) feeds "most searched" and "searched but not found" reports. */
export function trackSearch(term: string, results?: number, source = "search_page") {
  const q = term.trim().slice(0, 120);
  if (!q) return;
  track("search", { search_term: q, results, source });
}

export function trackLogin(method: string) {
  track("login", { method });
}

export function trackSignUp(method: string) {
  track("sign_up", { method });
}

/** A form that brings a lead: contact, newsletter, book request, bulk order, support. */
export function trackLead(form: string, extra: Params = {}) {
  track("generate_lead", { form, ...extra });
}
