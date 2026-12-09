/**
 * Sitemap index: one child per page type (pages, categories, products with
 * images, stores), each with the newest lastmod it contains. Submit this URL
 * in Google Search Console and Bing Webmaster Tools.
 */
import { siteUrl, sitemapIndex, xmlResponse } from "@/components/seo/sitemapXml";
import { sitemapFiles } from "@/components/seo/sitemaps";

export const revalidate = 3600;

export async function GET() {
  const files = await sitemapFiles();
  return xmlResponse(sitemapIndex(files.map((f) => ({ loc: siteUrl(`/sitemaps/${f.name}`), lastmod: f.lastmod }))));
}
