/** Server-side catalogue reads shared by layout, pages, sitemaps and feeds. */
import { api, apiOrNull } from "./api";
import { REVALIDATE } from "./config";
import type { Category, HomePayload, Paged, ProductCard, ProductDetail } from "./types";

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
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  city?: string | null;
}

export function listProducts(q: ProductListQuery, revalidate: number | false = REVALIDATE.category) {
  return api<Paged<ProductCard>>("/catalog/products", { query: { ...q, city: q.city ?? undefined }, revalidate });
}

/** Flatten a category tree (for sitemaps, lookups). */
export function flattenCategories(tree: Category[], parents: Category[] = []): { cat: Category; path: Category[] }[] {
  return tree.flatMap((c) => [{ cat: c, path: [...parents, c] }, ...flattenCategories(c.children ?? [], [...parents, c])]);
}
