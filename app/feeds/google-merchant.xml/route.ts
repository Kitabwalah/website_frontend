/**
 * Google Merchant Center product feed (free listings), RSS 2.0 with the g:
 * namespace. Built from the public listing (every in-stock, listed product),
 * cached for an hour.
 *
 * The public list rows carry no ISBN or description, so gtin is only sent
 * when a row has a valid ISBN (identifier_exists=no otherwise) and the
 * description falls back to title + author + publisher. When the backend adds
 * those fields to the list (or a feed route), they are picked up here.
 */
import { getAllProducts } from "@/lib/catalog";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import { decodeEntities, plainText, productImage, toNumber } from "@/lib/format";
import { isBookProduct, validIsbn } from "@/lib/seo";
import type { ProductCard } from "@/lib/types";

export const revalidate = 3600;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Strip characters XML 1.0 does not allow.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

const money = (n: number) => `${n.toFixed(2)} INR`;

type FeedRow = ProductCard & { isbn?: string | null; description?: string | null };

function item(p: FeedRow): string | null {
  const image = productImage(p, "large");
  const mrp = toNumber(p.regularPrice);
  const sp = toNumber(p.cityPrice ?? p.effectivePrice);
  if (!image || !mrp || !sp) return null;
  const title = decodeEntities(p.title).slice(0, 150);
  const book = isBookProduct(p);
  const desc =
    plainText(p.description || p.shortDescription, 5000) ||
    [title, p.author && `by ${p.author}`, p.publisher && `published by ${p.publisher}`, book && p.language && `in ${p.language}`].filter(Boolean).join(", ");
  const isbn = validIsbn(p.isbn);
  const brand = p.publisher?.trim() || SITE_NAME;
  const fields = [
    `<g:id>${p.id}</g:id>`,
    `<g:title>${esc(title)}</g:title>`,
    `<g:description>${esc(desc)}</g:description>`,
    `<g:link>${esc(`${SITE_URL}/product/${encodeURIComponent(p.slug)}`)}</g:link>`,
    `<g:image_link>${esc(image)}</g:image_link>`,
    `<g:availability>${p.inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
    `<g:price>${money(mrp)}</g:price>`,
    sp < mrp ? `<g:sale_price>${money(sp)}</g:sale_price>` : "",
    `<g:condition>${p.condition === "used_condition" ? "used" : "new"}</g:condition>`,
    `<g:brand>${esc(brand)}</g:brand>`,
    isbn ? `<g:gtin>${isbn.length === 10 ? `978${isbn.slice(0, 9)}${isbn13Check(`978${isbn.slice(0, 9)}`)}` : isbn}</g:gtin>` : `<g:identifier_exists>no</g:identifier_exists>`,
    `<g:google_product_category>${book ? "Media &gt; Books" : "Office Supplies"}</g:google_product_category>`,
    p.categories?.[0] ? `<g:product_type>${esc(p.categories.map((c) => decodeEntities(c.name)).join(" > "))}</g:product_type>` : "",
  ].filter(Boolean);
  return `<item>${fields.join("")}</item>`;
}

function isbn13Check(twelve: string): number {
  const sum = twelve.split("").reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}

export async function GET() {
  let products: FeedRow[] = [];
  try {
    products = await getAllProducts();
  } catch {
    return new Response("Feed temporarily unavailable", { status: 503, headers: { "Retry-After": "600" } });
  }
  const items = products.map(item).filter(Boolean).join("\n");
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
