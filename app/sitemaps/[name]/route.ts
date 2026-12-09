/** Child sitemaps listed by /sitemap.xml: pages, categories, products-<n> (with images), stores. */
import { urlset, xmlResponse } from "@/components/seo/sitemapXml";
import { PRODUCTS_PER_SITEMAP, categoryEntries, pageEntries, productEntries, storeEntries } from "@/components/seo/sitemaps";

export const revalidate = 3600;

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (name === "pages.xml") return xmlResponse(urlset(await pageEntries()));
  if (name === "categories.xml") return xmlResponse(urlset(await categoryEntries()));
  if (name === "stores.xml") return xmlResponse(urlset(await storeEntries()));
  const m = /^products-(\d{1,3})\.xml$/.exec(name);
  if (m) {
    const n = Number(m[1]);
    const part = (await productEntries()).slice((n - 1) * PRODUCTS_PER_SITEMAP, n * PRODUCTS_PER_SITEMAP);
    if (n >= 1 && part.length) return xmlResponse(urlset(part));
  }
  return new Response("Not found", { status: 404 });
}
