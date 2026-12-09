/** URL <-> API mapping for every listing (shop, category, store, exam, search).
 *  All filter state lives in the URL so a filtered page can be shared. */
import type { ProductListQuery } from "@/lib/catalog";

export type SP = Record<string, string | string[] | undefined>;

export const PAGE_SIZE = 40;

export const SORTS = [
  { key: "popularity", label: "Popularity", sortBy: "popularity", order: "desc" },
  { key: "price_asc", label: "Price: low to high", sortBy: "price", order: "asc" },
  { key: "price_desc", label: "Price: high to low", sortBy: "price", order: "desc" },
  { key: "newest", label: "Newest first", sortBy: "newest", order: "desc" },
  { key: "rating", label: "Customer rating", sortBy: "rating", order: "desc" },
  { key: "discount", label: "Biggest discount", sortBy: "discount", order: "desc" },
] as const;

export const SEARCH_SORTS = [{ key: "relevance", label: "Relevance", sortBy: "relevance", order: "desc" }, ...SORTS] as const;

export const PRICE_BUCKETS: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₹100", max: 100 },
  { label: "₹100 to ₹200", min: 100, max: 200 },
  { label: "₹200 to ₹500", min: 200, max: 500 },
  { label: "₹500 to ₹1,000", min: 500, max: 1000 },
  { label: "Over ₹1,000", min: 1000 },
];

export const DISCOUNTS = [10, 25, 40, 50];

/** Keys that change the result set (anything but page). */
export const FILTER_KEYS = ["sort", "min", "max", "instock", "condition", "rating", "discount", "author", "publisher", "language", "cat"] as const;

export function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function many(v: string | string[] | undefined): string[] {
  if (!v) return [];
  return (Array.isArray(v) ? v : [v]).map((s) => s.trim()).filter(Boolean).slice(0, 20);
}

function num(v: string | undefined, lo: number, hi: number): number | undefined {
  if (v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.floor(n) : undefined;
}

export function pageOf(sp: SP): number {
  return num(one(sp.page), 1, 10000) ?? 1;
}

export function hasFilters(sp: SP): boolean {
  return FILTER_KEYS.some((k) => sp[k] !== undefined && sp[k] !== "");
}

export function toApiQuery(sp: SP, opts: { search?: boolean } = {}): ProductListQuery & { sortBy?: string } {
  const sortKey = one(sp.sort);
  const list = opts.search ? SEARCH_SORTS : SORTS;
  const sort = list.find((s) => s.key === sortKey) ?? list[0];
  let minPrice = num(one(sp.min), 0, 1_000_000);
  let maxPrice = num(one(sp.max), 0, 1_000_000);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  const cond = one(sp.condition);
  const q: ProductListQuery & { sortBy?: string } = {
    page: pageOf(sp),
    limit: PAGE_SIZE,
    minPrice,
    maxPrice,
    inStock: one(sp.instock) === "1" ? true : undefined,
    condition: cond === "new" || cond === "used" ? cond : undefined,
    minRating: num(one(sp.rating), 1, 5),
    minDiscount: num(one(sp.discount), 1, 99),
    author: many(sp.author),
    publisher: many(sp.publisher),
    language: many(sp.language),
    categories: many(sp.cat),
  };
  if (!(opts.search && sort.key === "relevance")) {
    q.sortBy = sort.sortBy;
    q.order = sort.order;
  }
  return q;
}

/** Build a href from the current params with changes applied. `null` removes a
 *  key. Any filter change resets to page 1. */
export function hrefWith(base: string, sp: SP, changes: Record<string, string | string[] | null>, keepPage = false): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v === undefined) continue;
    if (k === "page" && !keepPage) continue;
    if (k in changes) continue;
    (Array.isArray(v) ? v : [v]).forEach((x) => p.append(k, x));
  }
  for (const [k, v] of Object.entries(changes)) {
    if (v === null) continue;
    (Array.isArray(v) ? v : [v]).forEach((x) => p.append(k, x));
  }
  if (p.get("page") === "1") p.delete("page");
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

/** Toggle one value in a multi-value key. */
export function toggleHref(base: string, sp: SP, key: string, value: string): string {
  const cur = many(sp[key]);
  const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
  return hrefWith(base, sp, { [key]: next.length ? next : null });
}

/** Canonical path for a listing: the clean URL plus ?page= for page 2+. */
export function listingCanonical(base: string, sp: SP): string {
  const page = pageOf(sp);
  return page > 1 ? `${base}?page=${page}` : base;
}
