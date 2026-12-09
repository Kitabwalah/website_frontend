/**
 * Kitabwalah for Business: types, the request basket and small helpers.
 * The catalog is admin-managed data (GET /business/catalog). When the API is
 * not live yet, `FALLBACK` lists the solution areas so the pages still work.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SegmentSlug = "school" | "enterprise" | "advertise" | "seller" | "reseller" | "other";

export interface CatalogItem { id: number; name: string; unit?: string | null; imageUrl?: string | null; minQuantity?: number | null }
export interface CatalogCategory { id: number | string; slug: string; name: string; description?: string | null; imageUrl?: string | null; items: CatalogItem[] }
export interface CatalogSegment { slug: string; name: string; description?: string | null; imageUrl?: string | null; categories: CatalogCategory[] }
export interface Catalog { segments: CatalogSegment[] }

export interface BasketLine { key: string; catalogItemId?: number; name: string; unit?: string; quantity: number; segment: string }

interface BasketState {
  lines: BasketLine[];
  add: (l: Omit<BasketLine, "quantity">, qty: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useBasket = create<BasketState>()(
  persist(
    (set) => ({
      lines: [],
      add: (l, qty) =>
        set((s) => {
          const q = Math.max(1, Math.floor(qty) || 1);
          const hit = s.lines.find((x) => x.key === l.key);
          return { lines: hit ? s.lines.map((x) => (x.key === l.key ? { ...x, quantity: x.quantity + q } : x)) : [...s.lines, { ...l, quantity: q }] };
        }),
      setQty: (key, qty) => set((s) => ({ lines: s.lines.map((x) => (x.key === key ? { ...x, quantity: Math.max(1, Math.floor(qty) || 1) } : x)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "kw-business-basket", version: 1, skipHydration: false },
  ),
);

export const SCHOOL_AREAS = [
  "Uniforms, ties, belts and badges",
  "School books and notebooks",
  "Stationery kits",
  "School bags",
  "Diaries and almanacs",
  "Report cards and printing",
  "Trophies and medals",
  "Sports kits",
  "Furniture",
  "Smart class and IT",
  "School ERP",
  "School website",
  "Admission forms",
];

export const ENTERPRISE_AREAS = ["Corporate gifting", "Bulk books and stationery", "Printing", "Office supplies", "Customised merchandise"];

const fb = (slug: string, names: string[]): CatalogCategory[] =>
  names.map((name, i) => ({ id: `${slug}-${i}`, slug: `${slug}-${i}`, name, items: [{ id: 0, name }] }));

export const FALLBACK: Record<"school" | "enterprise", CatalogSegment> = {
  school: { slug: "school", name: "Schools", description: "Everything a school buys, from one team.", categories: fb("school", SCHOOL_AREAS) },
  enterprise: { slug: "enterprise", name: "Enterprises", description: "Bulk orders for offices and organisations.", categories: fb("enterprise", ENTERPRISE_AREAS) },
};

export interface RequestPayload {
  segment: SegmentSlug;
  organization: string;
  contactName: string;
  phone: string;
  email?: string;
  city?: string;
  pincode?: string;
  message?: string;
  marketingOptIn: boolean;
  source?: string;
  items: { catalogItemId?: number; name: string; quantity?: number; notes?: string }[];
}

export interface QuoteLine { name: string; description?: string | null; quantity: number; unit?: string | null; unitPrice: number | string; gstRate?: number | string | null; amount?: number | string | null }
export interface Quote {
  code: string;
  status: string;
  organization?: string | null;
  contactName?: string | null;
  validUntil?: string | null;
  lines: QuoteLine[];
  subtotal?: number | string | null;
  discount?: number | string | null;
  deliveryCharge?: number | string | null;
  gstTotal?: number | string | null;
  total?: number | string | null;
  notes?: string | null;
  terms?: string | null;
  pdfUrl?: string | null;
  acceptedAt?: string | null;
}

export const SEGMENT_OPTIONS: { value: SegmentSlug; label: string }[] = [
  { value: "school", label: "School" },
  { value: "enterprise", label: "Enterprise" },
  { value: "advertise", label: "Advertising" },
  { value: "seller", label: "Seller" },
  { value: "other", label: "Something else" },
];

export function isSegment(v: string | null | undefined): v is SegmentSlug {
  return SEGMENT_OPTIONS.some((o) => o.value === v) || v === "reseller";
}
