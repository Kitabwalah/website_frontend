/**
 * Google Merchant Center product feed (free listings), RSS 2.0 with the g:
 * namespace. Bing Merchant Center accepts the same file. Cached for an hour.
 *
 * Source: GET /catalog/seo/products (ISBN-13, full description, all images,
 * category path) with a fallback to the public listing until that route is
 * deployed. Only real data is sent: gtin only for a checksum-valid ISBN,
 * brand only when a publisher is set, no invented shipping or MPN (shipping
 * is configured in Merchant Center).
 */
import { getSeoProducts, isIndexable, type SeoProduct } from "@/components/seo/feed";
import { siteUrl, xmlEscape as esc } from "@/components/seo/sitemapXml";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import { decodeEntities, plainText, toNumber } from "@/lib/format";
import { isBookProduct, validIsbn } from "@/lib/seo";

export const revalidate = 3600;

const money = (n: number) => `${n.toFixed(2)} INR`;

/** Google product taxonomy ids: 784 = Media > Books, 922 = Office Supplies. */
const BOOKS = 784;
const OFFICE = 922;

function item(p: SeoProduct): string | null {
  const [main, ...more] = p.images.map((i) => i.url);
  const mrp = toNumber(p.regularPrice);
  const sp = toNumber(p.effectivePrice);
  if (!main || !mrp || !sp) return null;
  const title = decodeEntities(p.title).replace(/\s+/g, " ").trim().slice(0, 150);
  const book = isBookProduct({ isbn: p.isbn13, author: p.author, categories: p.categories });
  const desc =
    plainText(p.description || p.shortDescription, 5000) ||
    [title, p.author && `by ${p.author}`, p.publisher && `published by ${p.publisher}`, p.edition && `${p.edition} edition`, book && p.language && `in ${p.language}`]
      .filter(Boolean)
      .join(", ");
  const gtin = validIsbn(p.isbn13);
  const brand = p.publisher?.trim();
  const leaf = p.categories[p.categories.length - 1];
  const parent = leaf?.parentSlug ? p.categories.find((c) => c.slug === leaf.parentSlug) : undefined;
  const productType = leaf ? [parent?.name, leaf.name].filter(Boolean).map((n) => decodeEntities(n as string)).join(" > ") : "";
  const fields = [
    `<g:id>${p.id}</g:id>`,
    `<g:title>${esc(title)}</g:title>`,
    `<g:description>${esc(desc)}</g:description>`,
    `<g:link>${esc(siteUrl(`/product/${p.slug}`))}</g:link>`,
    `<g:image_link>${esc(main)}</g:image_link>`,
    ...more.slice(0, 10).map((u) => `<g:additional_image_link>${esc(u)}</g:additional_image_link>`),
    `<g:availability>${p.inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
    `<g:price>${money(mrp)}</g:price>`,
    sp < mrp ? `<g:sale_price>${money(sp)}</g:sale_price>` : "",
    `<g:condition>${p.condition === "used_condition" ? "used" : "new"}</g:condition>`,
    brand ? `<g:brand>${esc(brand)}</g:brand>` : "",
    gtin ? `<g:gtin>${gtin}</g:gtin>` : "",
    // Google: identifier_exists=no only when there is neither a GTIN nor a brand.
    !gtin && !brand ? `<g:identifier_exists>no</g:identifier_exists>` : "",
    `<g:google_product_category>${book ? BOOKS : OFFICE}</g:google_product_category>`,
    productType ? `<g:product_type>${esc(productType)}</g:product_type>` : "",
    leaf ? `<g:custom_label_0>${esc(parent?.slug ?? leaf.slug)}</g:custom_label_0>` : "",
  ].filter(Boolean);
  return `<item>${fields.join("")}</item>`;
}

export async function GET() {
  let products: SeoProduct[] = [];
  try {
    products = await getSeoProducts();
  } catch {
    return new Response("Feed temporarily unavailable", { status: 503, headers: { "Retry-After": "600" } });
  }
  // A product hidden from Google search (noindex / canonical elsewhere) is kept out of Shopping too.
  const items = products.filter(isIndexable).map(item).filter(Boolean).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${esc(SITE_NAME)}</title>
<link>${SITE_URL}</link>
<description>${esc(`${SITE_NAME} products`)}</description>
${items}
</channel>
</rss>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
