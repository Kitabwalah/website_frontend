"use client";
/**
 * Cart. OWNED BY the commerce workstream (see docs/PLAN.md); keep these
 * exports stable because the header and product cards use them:
 *   useCart (zustand store) with: lines, count, add(productId, qty?, meta?),
 *   setQty(productId, qty), remove(productId), refresh(), qtyOf(productId)
 *
 * Model (same as the app): guests keep a local cart (productId + qty + display
 * snapshot) in localStorage. On login CartSync merges it into the server cart
 * (POST /cart/items) and from then on the server cart (GET /cart) is the truth:
 * line ids, unit prices, availability and the subtotal all come from it.
 *
 * Signed-in writes are optimistic: the line changes at once, the request runs
 * in a single queue (so fast taps reach the server in order), and on failure
 * the lines roll back to the last server answer and the error is rethrown for
 * the caller to toast ("This product is out of stock", max 20 per line...).
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, ApiError } from "./api";
import { useAuth } from "./auth";
import { useLocation } from "./location";
import type { ImageVersions, ProductCard } from "./types";

/** MAX_CART_ITEM_QUANTITY on the backend's AddCartItemDto / UpdateCartItemDto. */
export const MAX_LINE_QTY = 20;

export type LineSource = "kitabwalah" | "usedbooks";

export interface LocalLine {
  productId: number;
  quantity: number;
  /** Display snapshot only; never used for totals. */
  product?: Pick<ProductCard, "id" | "title" | "slug" | "primaryImage" | "effectivePrice" | "regularPrice" | "cityPrice" | "inStock">;
  serverItemId?: number;
  /** 'usedbooks' for a used-book line (ids collide with Kitabwalah ids). */
  source?: LineSource;
}

/* ---------------- Server cart (GET /cart, backend CartView) ---------------- */

export type CartItemIssue = "unavailable" | "out_of_stock" | "insufficient_stock";

export interface CartLineView {
  source?: LineSource;
  id: number;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  product: {
    id: number;
    title: string;
    slug: string;
    author: string | null;
    publisher: string | null;
    condition?: string;
    regularPrice: string;
    salePrice: string | null;
    cityPrice: string | null;
    inStock: boolean;
    stockQuantity: number;
    primaryImage: ImageVersions | null;
  };
  vendor: { id: number; storeName: string; storeSlug: string; vacationMode: boolean };
  isAvailable: boolean;
  issue: CartItemIssue | null;
}

export interface CartView {
  currency: "INR";
  items: CartLineView[];
  vendors: { source?: LineSource; vendor: { id: number; storeName: string }; itemCount: number; totalQuantity: number; subtotal: string }[];
  appliedCity: { id: number; name: string; slug: string } | null;
  itemCount: number;
  totalQuantity: number;
  /** Available lines only; GST-inclusive. Delivery, coupons and fees belong to the checkout quote. */
  subtotal: string;
  unavailableItemCount: number;
  usedBooksUnavailable?: true;
}

interface CartState {
  lines: LocalLine[];
  count: number;
  /** Last GET /cart answer when signed in; null for guests. */
  server: CartView | null;
  loading: boolean;
  /** Bumps after every server answer so quotes can refetch. */
  version: number;
  add: (productId: number, qty?: number, product?: LocalLine["product"]) => Promise<void>;
  setQty: (productId: number, qty: number, source?: LineSource) => Promise<void>;
  remove: (productId: number, source?: LineSource) => Promise<void>;
  refresh: () => Promise<void>;
  qtyOf: (productId: number) => number;
  /** CartSync: push guest lines into the server cart after login. Returns the lines that failed. */
  mergeGuest: () => Promise<{ title: string; message: string }[]>;
  /** CartSync on logout: forget the signed-in cart locally (it stays on the server). */
  resetLocal: () => void;
}

const countOf = (lines: LocalLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
const srcOf = (l: { source?: LineSource }) => l.source ?? "kitabwalah";
const same = (l: LocalLine, productId: number, source: LineSource = "kitabwalah") => l.productId === productId && srcOf(l) === source;
const signedIn = () => !!useAuth.getState().token;
const citySlug = () => useLocation.getState().citySlug ?? undefined;

function linesFromServer(view: CartView): LocalLine[] {
  return view.items.map((i) => ({
    productId: i.product.id,
    quantity: i.quantity,
    serverItemId: i.id,
    source: i.source ?? "kitabwalah",
    product: {
      id: i.product.id,
      title: i.product.title,
      slug: i.product.slug,
      primaryImage: i.product.primaryImage,
      effectivePrice: i.unitPrice,
      regularPrice: i.product.regularPrice,
      cityPrice: null,
      inStock: i.isAvailable,
    },
  }));
}

/** Calls a cart endpoint with the pricing city; retries without it on "Unknown city" (as the app does). */
async function cartCall(path: string, opts: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: Record<string, unknown>; query?: Record<string, string | undefined> } = {}): Promise<CartView> {
  const city = citySlug();
  const run = (withCity: boolean) => {
    const method = opts.method ?? "GET";
    const inBody = method === "POST" || method === "PUT";
    return api<CartView>(path, {
      method,
      body: inBody ? { ...opts.body, ...(withCity && city ? { city } : {}) } : undefined,
      query: { ...opts.query, ...(!inBody && withCity && city ? { city } : {}) },
    });
  };
  try {
    return await run(true);
  } catch (e) {
    if (city && e instanceof ApiError && /unknown city/i.test(e.message)) return run(false);
    throw e;
  }
}

/** One queue for every signed-in write so taps reach the server in order. */
let queue: Promise<unknown> = Promise.resolve();
let pending = 0;
/** The newest server answer, even when it was not applied to the lines yet. */
let latest: CartView | null = null;
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  pending++;
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined).finally(() => {
    pending--;
  });
  return run;
}

function findItem(view: CartView | null, productId: number, source: LineSource) {
  return view?.items.find((i) => i.product.id === productId && (i.source ?? "kitabwalah") === source) ?? null;
}

/** Bring one server line to an absolute quantity (0 removes it), resolving the line id when the request runs. */
async function syncQty(productId: number, source: LineSource, qty: number): Promise<CartView> {
  // POST adds to an existing line, so the current server cart must be known first
  if (!latest) latest = await cartCall("/cart");
  const item = findItem(latest, productId, source);
  const q = source === "usedbooks" ? { source } : undefined;
  if (qty <= 0) return item ? cartCall(`/cart/items/${item.id}`, { method: "DELETE", query: q }) : (latest ?? cartCall("/cart"));
  if (item) return cartCall(`/cart/items/${item.id}`, { method: "PUT", body: { quantity: qty }, query: q });
  return cartCall("/cart/items", { method: "POST", body: { productId, quantity: qty, ...(source === "usedbooks" ? { source } : {}) } });
}

const limitError = () => new ApiError(400, [`You can add up to ${MAX_LINE_QTY} of one item.`], null);

export const useCart = create<CartState>()(
  persist(
    (set, get) => {
      /** Apply a server answer unless more writes are still queued (the last one wins). */
      const applyServer = (view: CartView, force = false) => {
        latest = view;
        if (!force && pending > 1) return;
        const lines = linesFromServer(view);
        set((s) => ({ server: view, lines, count: countOf(lines), version: s.version + 1 }));
      };

      const rollback = async () => {
        if (latest) {
          const lines = linesFromServer(latest);
          set({ lines, count: countOf(lines), server: latest });
        }
        try {
          applyServer(await enqueue(() => cartCall("/cart")), true);
        } catch {
          /* keep the last known server lines */
        }
      };

      const setLocal = (lines: LocalLine[]) => set({ lines, count: countOf(lines) });

      /** Optimistic local change, then the server write; rolls back and rethrows on failure. */
      const write = async (productId: number, source: LineSource, qty: number) => {
        if (!signedIn()) return;
        try {
          applyServer(await enqueue(() => syncQty(productId, source, qty)));
        } catch (e) {
          await rollback();
          throw e;
        }
      };

      return {
        lines: [],
        count: 0,
        server: null,
        loading: false,
        version: 0,

        add: async (productId, qty = 1, product) => {
          const lines = [...get().lines];
          const i = lines.findIndex((l) => same(l, productId));
          const current = i >= 0 ? lines[i].quantity : 0;
          const next = Math.min(MAX_LINE_QTY, current + qty);
          if (next === current) throw limitError();
          if (i >= 0) lines[i] = { ...lines[i], quantity: next, product: lines[i].product ?? product };
          else lines.push({ productId, quantity: next, product, source: "kitabwalah" });
          setLocal(lines);
          await write(productId, "kitabwalah", next);
        },

        setQty: async (productId, qty, source = "kitabwalah") => {
          if (qty <= 0) return get().remove(productId, source);
          const lines = get().lines;
          const line = lines.find((l) => same(l, productId, source));
          if (!line) {
            if (source === "kitabwalah") return get().add(productId, qty);
            return;
          }
          const next = Math.min(MAX_LINE_QTY, qty);
          if (next === line.quantity) {
            if (qty > MAX_LINE_QTY) throw limitError();
            return;
          }
          setLocal(lines.map((l) => (l === line ? { ...l, quantity: next } : l)));
          await write(productId, source, next);
        },

        remove: async (productId, source = "kitabwalah") => {
          setLocal(get().lines.filter((l) => !same(l, productId, source)));
          await write(productId, source, 0);
        },

        refresh: async () => {
          if (!signedIn()) return;
          set({ loading: true });
          try {
            applyServer(await enqueue(() => cartCall("/cart")), true);
          } finally {
            set({ loading: false });
          }
        },

        qtyOf: (productId) => get().lines.find((l) => same(l, productId))?.quantity ?? 0,

        mergeGuest: async () => {
          const guest = get().lines.filter((l) => !l.serverItemId);
          const failed: { title: string; message: string }[] = [];
          if (!signedIn()) return failed;
          set({ loading: true });
          try {
            await enqueue(async () => {
              for (const l of guest) {
                try {
                  await cartCall("/cart/items", {
                    method: "POST",
                    body: { productId: l.productId, quantity: Math.min(MAX_LINE_QTY, l.quantity), ...(l.source === "usedbooks" ? { source: "usedbooks" } : {}) },
                  });
                } catch (e) {
                  failed.push({ title: l.product?.title ?? "An item", message: e instanceof ApiError ? e.message : "Could not be added" });
                }
              }
            });
            applyServer(await enqueue(() => cartCall("/cart")), true);
          } finally {
            set({ loading: false });
          }
          return failed;
        },

        resetLocal: () => {
          latest = null;
          set({ lines: [], count: 0, server: null });
        },
      };
    },
    {
      name: "kw-cart",
      partialize: (s) => ({ lines: s.lines, count: s.count }),
    },
  ),
);
