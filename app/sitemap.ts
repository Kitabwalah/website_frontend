import type { MetadataRoute } from "next";
import { flattenCategories, getCategoryTree, getSitemapProducts, getStores, listExams } from "@/lib/catalog";
import { SITE_URL } from "@/lib/config";

export const revalidate = 3600;

/** One sitemap (well under Google's 50,000 URL limit): static pages,
 *  categories (WordPress-style parent/child paths), exams, stores and every
 *  listed product. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [tree, products, stores, exams] = await Promise.all([
    getCategoryTree(),
    getSitemapProducts().catch(() => []),
    getStores().catch(() => []),
    listExams(),
  ]);

  const statics: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...["/same-day", "/print", "/used-books", "/used-books/sell", "/book-request", "/gift-cards", "/stores", "/sell", "/enterprise", "/advertise", "/track-order", "/faq", "/contact", "/blog", "/certificate-verification"].map((p) => ({
      url: `${SITE_URL}${p}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];

  const cats: MetadataRoute.Sitemap = flattenCategories(tree)
    .filter(({ cat }) => cat.slug !== "same-day")
    .map(({ path }) => ({
      url: `${SITE_URL}/product-category/${path.slice(-2).map((c) => c.slug).join("/")}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: path.length === 1 ? 0.8 : 0.7,
    }));

  return [
    ...statics,
    ...cats,
    ...exams.map((e) => ({ url: `${SITE_URL}/exams/${e.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...stores.map((s) => ({ url: `${SITE_URL}/store/${s.storeSlug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...products.map((p) => ({
      url: `${SITE_URL}/product/${encodeURIComponent(p.slug)}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
