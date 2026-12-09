/** Metadata + JSON-LD builders for catalogue pages. Server-only by usage. */
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./config";
import { decodeEntities, img, plainText, sellingPrice, toNumber } from "./format";
import type { ProductCard, ProductDetail } from "./types";

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const DEFAULT_OG_IMAGE = "/brand/kicon.png";

/** One place to build page metadata so every page has title, description,
 *  canonical and OG/Twitter cards. */
export function pageMetadata({
  title,
  description,
  path,
  image,
  noindex = false,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const desc = plainText(description, 160);
  const images = image ? [{ url: image }] : [{ url: DEFAULT_OG_IMAGE }];
  return {
    title,
    description: desc,
    alternates: { canonical: path },
    openGraph: { type, title, description: desc, url: absoluteUrl(path), siteName: SITE_NAME, locale: "en_IN", images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description: desc, images: images.map((i) => i.url) },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}

// ---------- JSON-LD ----------

type Ld = Record<string, unknown>;

export function organizationLd(): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/brand/kicon.png"),
  };
}

export function websiteLd(): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-IN",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface Crumb {
  name: string;
  href: string;
}

export function breadcrumbLd(crumbs: Crumb[]): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.href) })),
  };
}

export function itemListLd(items: Pick<ProductCard, "slug" | "title">[], startIndex = 0): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: startIndex + i + 1, url: absoluteUrl(`/product/${p.slug}`), name: decodeEntities(p.title) })),
  };
}

/** A real ISBN-10/13 (digits only after stripping hyphens/spaces), else null. */
export function validIsbn(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{13}$/.test(s)) {
    const sum = s.split("").reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0 ? s : null;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = s.split("").reduce((n, d, i) => n + (d === "X" ? 10 : Number(d)) * (10 - i), 0);
    return sum % 11 === 0 ? s : null;
  }
  return null;
}

export function isBookProduct(p: { isbn?: string | null; author?: string | null; categories?: { slug: string }[] }): boolean {
  if (p.isbn || p.author) return true;
  return !(p.categories ?? []).some((c) => /stationery|notebook|pen|gift/.test(c.slug));
}

export function productLd(p: ProductDetail): Ld {
  const title = decodeEntities(p.title);
  const price = sellingPrice(p);
  const images = p.images.map((i) => img(i.versions, "large")).filter(Boolean);
  const isbn = validIsbn(p.isbn);
  const ld: Ld = {
    "@context": "https://schema.org",
    "@type": isbn ? ["Product", "Book"] : "Product",
    name: title,
    url: absoluteUrl(`/product/${p.slug}`),
    image: images,
    description: plainText(p.shortDescription || p.description, 500) || title,
    sku: p.sku ?? String(p.id),
    ...(isbn ? { isbn, gtin13: isbn.length === 13 ? isbn : undefined } : {}),
    ...(p.publisher ? { brand: { "@type": "Brand", name: p.publisher } } : {}),
    ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
    ...(p.language ? { inLanguage: p.language } : {}),
    ...(p.pages ? { numberOfPages: p.pages } : {}),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/product/${p.slug}`),
      priceCurrency: "INR",
      price: price.toFixed(2),
      availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: p.condition === "used_condition" ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: p.vendor?.storeName || SITE_NAME },
    },
  };
  const count = p.rating?.count ?? 0;
  const avg = toNumber(p.rating?.average);
  if (count > 0 && avg > 0) {
    ld.aggregateRating = { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: count, bestRating: 5, worstRating: 1 };
  }
  return ld;
}
