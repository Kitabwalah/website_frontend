"use client";
/**
 * Tracking. Mirrors what the app sends: GA4 e-commerce events in the browser
 * (when NEXT_PUBLIC_GA_ID is set) plus the backend's own search analytics
 * (searchId + click positions, see backend docs/SEARCH_ANALYTICS.md), which
 * the search workstream calls directly.
 *
 * Event names follow GA4's recommended e-commerce schema:
 * view_item_list, select_item, view_item, add_to_cart, remove_from_cart,
 * view_cart, begin_checkout, add_shipping_info, add_payment_info, purchase,
 * search, login, sign_up, generate_lead.
 */
type Params = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", event, { currency: "INR", ...params });
  } catch {
    /* analytics must never break the page */
  }
  if (process.env.NODE_ENV !== "production") console.debug("[track]", event, params);
}
