/**
 * Server-side catalogue data for sitemaps and the Merchant feed.
 *
 * Reads GET /catalog/seo/products and /catalog/seo/categories (backend
 * branch feat/seo: ISBN-13, description, all images, category path,
 * updatedAt, noindex). Until those routes are live it falls back to the
 * public listing and category tree, so nothing breaks before the deploy.
 */
import "server-only";
import { api } from "@/lib/api";
import { flattenCategories, getAllProducts, getCategoryTree } from "@/lib/catalog";
import { REVALIDATE } from "@/lib/config";
import { productImage } from "@/lib/format";
import type { ProductCard } from "@/lib/types";

export interface SeoProduct {
  id: number;
  slug: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  isbn13: string | null;
  author: string | null;
  publisher: string | null;
  language: string | null;
  binding: string | null;
  edition: string | null;
  pages: number | null;
  condition: string;
  regularPrice: string;
  salePrice: string | null;
  effectivePrice: string;
  inStock: boolean;
  images: { url: string; isPrimary: boolean }[];
  categories: { slug: string; name: string; parentSlug: string | null }[];
  vendorName: string | null;
  metaTitle: string | null;
  noindex: boolean;
  canonicalUrl: string | null;
  ratingAverage: string | null;
  reviewCount: number;
  updatedAt: string | null;
}

export interface SeoCategory {
  id: number;
  slug: string;
  name: string;
  parentSlug: string | null;
  imageUrl: string | null;
  noindex: boolean;
  updatedAt: string | null;
}

interface SeoPage {
  items: SeoProduct[];
  totalPages: number;
}

/** Small pages: Next's fetch cache skips entries over 2 MB. */
const PAGE_SIZE = 250;

async function fromSeoRoute(): Promise<SeoProduct[] | null> {
  try {
    const first = await api<SeoPage>("/catalog/seo/products", { query: { page: 1, limit: PAGE_SIZE }, revalidate: REVALIDATE.sitemap, tags: ["seo-products"] });
    const pages = Math.min(first.totalPages ?? 1, 200);
    const rest = await Promise.all(
      Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
        api<SeoPage>("/catalog/seo/products", { query: { page: i + 2, limit: PAGE_SIZE }, revalidate: REVALIDATE.sitemap, tags: ["seo-products"] }).then((r) => r.items),
      ),
    );
    return [first.items, ...rest].flat();
  } catch {
    return null; // route not deployed yet (404) or a page failed: use the fallback
  }
}

function fromCard(p: ProductCard): SeoProduct {
  const image = productImage(p, "large");
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    shortDescription: p.shortDescription ?? null,
    description: null,
    isbn13: null,
    author: p.author,
    publisher: p.publisher,
    language: p.language ?? null,
    binding: null,
    edition: null,
    pages: null,
    condition: p.condition ?? "new_condition",
    regularPrice: p.regularPrice,
    salePrice: p.salePrice,
    effectivePrice: p.effectivePrice,
    inStock: p.inStock,
    images: image ? [{ url: image, isPrimary: true }] : [],
    categories: (p.categories ?? []).map((c) => ({ slug: c.slug, name: c.name, parentSlug: null })),
    vendorName: p.vendor?.storeName ?? null,
    metaTitle: null,
    noindex: false,
    canonicalUrl: null,
    ratingAverage: p.averageRating ? String(p.averageRating) : null,
    reviewCount: p.reviewCount ?? 0,
    updatedAt: p.createdAt ?? null,
  };
}

/** Every public product with what sitemaps and the feed need. */
export async function getSeoProducts(): Promise<SeoProduct[]> {
  const rich = await fromSeoRoute();
  if (rich) return rich;
  return (await getAllProducts()).map(fromCard);
}

/** Every active category (WordPress-style parent/child paths come from parentSlug). */
export async function getSeoCategories(): Promise<SeoCategory[]> {
  try {
    const r = await api<SeoCategory[]>("/catalog/seo/categories", { revalidate: REVALIDATE.sitemap, tags: ["categories"] });
    if (Array.isArray(r) && r.length) return r;
  } catch {
    /* fall back */
  }
  return flattenCategories(await getCategoryTree()).map(({ cat, path }) => ({
    id: cat.id,
    slug: cat.slug,
    name: cat.name,
    parentSlug: path.length > 1 ? path[path.length - 2].slug : null,
    imageUrl: cat.imageUrl,
    noindex: false,
    updatedAt: null,
  }));
}

/** /product-category/parent/child for children (the URLs WordPress used), else /product-category/slug. */
export function categoryPath(c: { slug: string; parentSlug: string | null }): string {
  return c.parentSlug ? `/product-category/${c.parentSlug}/${c.slug}` : `/product-category/${c.slug}`;
}

/** True when a product's own page should be in sitemaps (no noindex, no canonical pointing elsewhere). */
export function isIndexable(p: Pick<SeoProduct, "noindex" | "canonicalUrl" | "slug">): boolean {
  if (p.noindex) return false;
  if (!p.canonicalUrl) return true;
  return p.canonicalUrl.replace(/\/+$/, "").endsWith(`/product/${p.slug}`);
}
