/** Server-side catalogue reads shared by layout, pages, sitemaps and feeds. */
import { api, apiOrNull } from "./api";
import { REVALIDATE } from "./config";
import type { Banner, Category, HomePayload, Paged, ProductCard, ProductDetail } from "./types";

export async function getCategoryTree(): Promise<Category[]> {
  try {
    const r = await api<Paged<Category> | Category[]>("/catalog/categories", { query: { limit: 100 }, revalidate: REVALIDATE.category, tags: ["categories"] });
    const items = Array.isArray(r) ? r : r.items;
    return [...items].sort((a, b) => a.displayOrder - b.displayOrder);
  } catch {
    return [];
  }
}

export function getHome(city?: string | null) {
  return api<HomePayload>("/catalog/home", { query: { city: city ?? undefined }, revalidate: REVALIDATE.home, tags: ["home"] });
}

export function getProduct(slug: string, city?: string | null) {
  return apiOrNull<ProductDetail>(`/catalog/products/${encodeURIComponent(slug)}`, {
    query: { city: city ?? undefined },
    revalidate: REVALIDATE.product,
    tags: [`product:${slug}`],
  });
}

export function getCategory(slug: string) {
  return apiOrNull<Category>(`/catalog/categories/${encodeURIComponent(slug)}`, { revalidate: REVALIDATE.category, tags: [`category:${slug}`] });
}

export interface ProductListQuery {
  categorySlug?: string;
  vendorId?: number;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  /** price | newest | popularity | rating | discount (backend ProductSortBy). */
  sortBy?: string;
  /** @deprecated the backend reads `order`; kept for existing callers. */
  sortOrder?: "asc" | "desc";
  order?: "asc" | "desc";
  onSale?: boolean;
  minDiscount?: number;
  minRating?: number;
  condition?: "new" | "used";
  author?: string[];
  publisher?: string[];
  language?: string[];
  categories?: string[];
  sameDay?: boolean;
  sameDayPincode?: string;
  page?: number;
  limit?: number;
  city?: string | null;
}

export function listProducts(q: ProductListQuery, revalidate: number | false = REVALIDATE.category) {
  const { sortOrder, ...rest } = q;
  return api<Paged<ProductCard>>("/catalog/products", { query: { ...rest, order: rest.order ?? sortOrder, city: q.city ?? undefined }, revalidate });
}

export interface FacetValue {
  value: string;
  count: number;
}

/** GET /catalog/products/facets: the filter panel for one scope (category and/or store). */
export interface ProductFacets {
  total: number;
  priceRange: { min: string | null; max: string | null };
  availability: { inStock: number; outOfStock: number };
  onSale: number;
  condition: { new: number; used: number };
  ratings: { minRating: number; count: number }[];
  authors: FacetValue[];
  publishers: FacetValue[];
  languages: FacetValue[];
  categories?: { slug: string; name: string; count: number }[];
}

export async function getFacets(q: { categorySlug?: string; vendorId?: number }): Promise<ProductFacets | null> {
  try {
    return await api<ProductFacets>("/catalog/products/facets", { query: q, revalidate: REVALIDATE.category });
  } catch {
    return null;
  }
}

export async function getRelated(productId: number): Promise<ProductCard[]> {
  try {
    const r = await api<{ items: ProductCard[] } | ProductCard[]>(`/catalog/products/${productId}/related`, { revalidate: REVALIDATE.product });
    return Array.isArray(r) ? r : r.items ?? [];
  } catch {
    return [];
  }
}

export interface Exam {
  id: number;
  name?: string;
  title?: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  stream?: string | null;
}

export interface ExamDetail {
  exam: Exam;
  categories: { id: number; name?: string; title?: string; slug: string }[];
  products: Paged<ProductCard>;
}

/** GET /catalog/exams/:slug (ExamProductsDto: page, limit). Null on 404. */
export async function getExam(slug: string, page = 1, limit = 40): Promise<ExamDetail | null> {
  const r = await apiOrNull<Record<string, unknown>>(`/catalog/exams/${encodeURIComponent(slug)}`, { query: { page, limit }, revalidate: REVALIDATE.category });
  if (!r) return null;
  const exam = ((r.exam as Exam) ?? (r as unknown as Exam)) as Exam;
  const categories = (Array.isArray(r.categories) ? r.categories : []) as ExamDetail["categories"];
  const p = (r.products ?? { items: [], page, limit, total: 0, totalPages: 0 }) as Paged<ProductCard>;
  return { exam, categories, products: { ...p, items: p.items ?? [] } };
}

export async function listExams(): Promise<Exam[]> {
  try {
    const r = await api<Exam[] | { items: Exam[] }>("/catalog/exams", { revalidate: REVALIDATE.static });
    return Array.isArray(r) ? r : r.items ?? [];
  } catch {
    return [];
  }
}

/** Every listed product, paged at the API's max (100). Each page is cached for
 *  an hour, so sitemaps, the Merchant feed and the store list share one crawl. */
export async function getAllProducts(): Promise<ProductCard[]> {
  const first = await api<Paged<ProductCard>>("/catalog/products", { query: { page: 1, limit: 100, sortBy: "newest" }, revalidate: REVALIDATE.sitemap, tags: ["all-products"] });
  const pages = Math.min(first.totalPages ?? 1, 200);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      api<Paged<ProductCard>>("/catalog/products", { query: { page: i + 2, limit: 100, sortBy: "newest" }, revalidate: REVALIDATE.sitemap, tags: ["all-products"] })
        .then((r) => r.items)
        .catch(() => [] as ProductCard[]),
    ),
  );
  const seen = new Set<number>();
  return [first.items, ...rest].flat().filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

/** Slugs + last change for the sitemap. Tries GET /catalog/sitemap (planned
 *  backend route) first, then falls back to paging the public listing. */
export async function getSitemapProducts(): Promise<{ slug: string; updatedAt?: string }[]> {
  try {
    const r = await api<{ products?: { slug: string; updatedAt?: string }[]; items?: { slug: string; updatedAt?: string }[] } | { slug: string; updatedAt?: string }[]>("/catalog/sitemap", {
      revalidate: REVALIDATE.sitemap,
    });
    const list = Array.isArray(r) ? r : r.products ?? r.items ?? [];
    if (list.length) return list;
  } catch {
    /* route not deployed yet: fall back */
  }
  const all = await getAllProducts();
  return all.map((p) => ({ slug: p.slug, updatedAt: p.createdAt }));
}

export interface StoreSummary {
  id: number;
  storeName: string;
  storeSlug: string;
  storeLogo?: string | null;
  isVerified?: boolean;
  productCount: number;
}

/** Public stores. There is no public vendor route yet, so the list is built
 *  from the vendors on listed products (tries GET /catalog/stores first). */
export async function getStores(): Promise<StoreSummary[]> {
  try {
    const r = await api<StoreSummary[] | { items: StoreSummary[] }>("/catalog/stores", { revalidate: REVALIDATE.sitemap });
    const list = Array.isArray(r) ? r : r.items ?? [];
    if (list.length) return list;
  } catch {
    /* fall back */
  }
  const all = await getAllProducts().catch(() => [] as ProductCard[]);
  const map = new Map<string, StoreSummary>();
  for (const p of all) {
    const v = p.vendor as (ProductCard["vendor"] & { storeLogo?: string | null; isVerified?: boolean }) | null | undefined;
    if (!v?.storeSlug) continue;
    const cur = map.get(v.storeSlug);
    if (cur) cur.productCount += 1;
    else map.set(v.storeSlug, { id: v.id, storeName: v.storeName, storeSlug: v.storeSlug, storeLogo: v.storeLogo ?? null, isVerified: v.isVerified, productCount: 1 });
  }
  return [...map.values()].sort((a, b) => b.productCount - a.productCount);
}

/** Flatten a category tree (for sitemaps, lookups). */
export function flattenCategories(tree: Category[], parents: Category[] = []): { cat: Category; path: Category[] }[] {
  return tree.flatMap((c) => [{ cat: c, path: [...parents, c] }, ...flattenCategories(c.children ?? [], [...parents, c])]);
}

/** The poster an admin set for one category page (placement=category), or null. */
export async function getCategoryPoster(slug: string): Promise<Banner | null> {
  try {
    const r = await api<Banner[]>("/catalog/banners", { query: { placement: "category", categorySlug: slug }, revalidate: REVALIDATE.category, tags: [`category:${slug}`] });
    return Array.isArray(r) && r.length ? r[0] : null;
  } catch {
    return null;
  }
}

/** Every category that has a poster, in category order (top level and their children). */
export async function getCategoryPosters(tree: Category[]): Promise<{ cat: Category; poster: Banner }[]> {
  const cats = flattenCategories(tree).map((x) => x.cat);
  const posters = await Promise.all(cats.map((c) => getCategoryPoster(c.slug)));
  return cats.flatMap((cat, i) => (posters[i] ? [{ cat, poster: posters[i] as Banner }] : []));
}
