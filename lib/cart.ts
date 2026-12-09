"use client";
/**
 * Cart. OWNED BY the commerce workstream (see docs/PLAN.md); keep these
 * exports stable because the header and product cards use them:
 *   useCart (zustand store) with: lines, count, add(productId, qty?, meta?),
 *   setQty(productId, qty), remove(productId), refresh(), qtyOf(productId)
 *
 * Model: guests keep a local cart (productId + qty + display snapshot);
 * on login it is merged into the server cart (/cart/items) and from then on
 * the server cart is the truth. Prices always come from the server.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductCard } from "./types";

export interface LocalLine {
  productId: number;
  quantity: number;
  /** Display snapshot only; never used for totals. */
  product?: Pick<ProductCard, "id" | "title" | "slug" | "primaryImage" | "effectivePrice" | "regularPrice" | "cityPrice" | "inStock">;
  serverItemId?: number;
}

interface CartState {
  lines: LocalLine[];
  count: number;
  add: (productId: number, qty?: number, product?: LocalLine["product"]) => Promise<void>;
  setQty: (productId: number, qty: number) => Promise<void>;
  remove: (productId: number) => Promise<void>;
  refresh: () => Promise<void>;
  qtyOf: (productId: number) => number;
}

const countOf = (lines: LocalLine[]) => lines.reduce((n, l) => n + l.quantity, 0);

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      count: 0,
      add: async (productId, qty = 1, product) => {
        const lines = [...get().lines];
        const i = lines.findIndex((l) => l.productId === productId);
        if (i >= 0) lines[i] = { ...lines[i], quantity: lines[i].quantity + qty };
        else lines.push({ productId, quantity: qty, product });
        set({ lines, count: countOf(lines) });
      },
      setQty: async (productId, qty) => {
        const lines = get()
          .lines.map((l) => (l.productId === productId ? { ...l, quantity: qty } : l))
          .filter((l) => l.quantity > 0);
        set({ lines, count: countOf(lines) });
      },
      remove: async (productId) => {
        const lines = get().lines.filter((l) => l.productId !== productId);
        set({ lines, count: countOf(lines) });
      },
      refresh: async () => {},
      qtyOf: (productId) => get().lines.find((l) => l.productId === productId)?.quantity ?? 0,
    }),
    { name: "kw-cart", partialize: (s) => ({ lines: s.lines, count: s.count }) },
  ),
);
