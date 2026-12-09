/**
 * What goes in each child sitemap. Shared by /sitemap.xml (the index) and
 * /sitemaps/<name>.xml so the index lists exactly the files that exist.
 *
 *   pages.xml          home, shop and the service/content pages
 *   categories.xml     every active category (WordPress parent/child paths)
 *   products-<n>.xml   indexable products, 10,000 per file, with images
 *   stores.xml         seller store pages
 */
import "server-only";
import { getStores, listExams } from "@/lib/catalog";
import { categoryPath, getSeoCategories, getSeoProducts, isIndexable } from "./feed";
import { latest, siteUrl, type UrlEntry } from "./sitemapXml";

export const PRODUCTS_PER_SITEMAP = 10_000;

/** Pages with real content worth a search result. Utility and account pages are left out. */
const STATIC_PATHS = [
  "/",
  "/shop",
  "/same-day",
  "/print",
  "/used-books",
  "/used-books/sell",
  "/book-request",
  "/gift-cards",
  "/stores",
  "/sell",
  "/business",
  "/business/schools",
  "/business/enterprise",
  "/business/sell",
  "/business/advertise",
  "/business/request",
  "/faq",
  "/contact",
  "/blog",
  "/certificate-verification",
  "/pages/about-us",
  "/pages/privacy-policy",
  "/pages/terms-and-conditions",
  "/pages/refund-policy",
  "/pages/shipping-policy",
];

export async function pageEntries(): Promise<UrlEntry[]> {
  const exams = await listExams();
  return [
    ...STATIC_PATHS.map((p) => ({ loc: siteUrl(p) })),
    ...exams.map((e) => ({ loc: siteUrl(`/exams/${e.slug}`) })),
  ];
}

export async function categoryEntries(): Promise<UrlEntry[]> {
  const cats = await getSeoCategories();
  return cats
    .filter((c) => c.slug !== "same-day" && !c.noindex)
    .map((c) => ({ loc: siteUrl(categoryPath(c)), lastmod: c.updatedAt, images: c.imageUrl ? [c.imageUrl] : [] }));
}

export async function productEntries(): Promise<UrlEntry[]> {
  const products = await getSeoProducts();
  return products.filter(isIndexable).map((p) => ({
    loc: siteUrl(`/product/${p.slug}`),
    lastmod: p.updatedAt,
    images: p.images.map((i) => i.url).slice(0, 5),
  }));
}

export async function storeEntries(): Promise<UrlEntry[]> {
  const stores = await getStores().catch(() => []);
  return stores.filter((s) => s.storeSlug).map((s) => ({ loc: siteUrl(`/store/${s.storeSlug}`) }));
}

/** Child sitemap names in index order, each with its newest lastmod. */
export async function sitemapFiles(): Promise<{ name: string; lastmod: string | null }[]> {
  const [cats, products, stores] = await Promise.all([categoryEntries(), productEntries(), storeEntries()]);
  const files: { name: string; lastmod: string | null }[] = [
    { name: "pages.xml", lastmod: null },
    { name: "categories.xml", lastmod: latest(cats.map((c) => c.lastmod)) },
  ];
  const chunks = Math.max(1, Math.ceil(products.length / PRODUCTS_PER_SITEMAP));
  for (let i = 0; i < chunks; i++) {
    const part = products.slice(i * PRODUCTS_PER_SITEMAP, (i + 1) * PRODUCTS_PER_SITEMAP);
    files.push({ name: `products-${i + 1}.xml`, lastmod: latest(part.map((p) => p.lastmod)) });
  }
  if (stores.length) files.push({ name: "stores.xml", lastmod: null });
  return files;
}
