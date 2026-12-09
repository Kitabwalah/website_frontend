import { asset } from "@/lib/assets";
/** Metadata + JSON-LD builders for catalogue pages. Server-only by usage. */
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./config";
import { decodeEntities, img, plainText, sellingPrice, toNumber } from "./format";
import type { ProductCard, ProductDetail } from "./types";

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const DEFAULT_OG_IMAGE = asset("/brand/kicon.png");

/** One place to build page metadata so every page has title, description,
 *  canonical and OG/Twitter cards. */
export function pageMetadata({
  title,
  description,
  path,
  image,
  noindex = false,
  type = "website",
  seo,
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
  /** Admin overrides from the API (`seo` on product/category detail). Win over the templates. */
  seo?: PublicSeo | null;
}): Metadata {
  const t = seo?.title?.trim() || title;
  const desc = plainText(seo?.description?.trim() || description, 160);
  const canonical = seo?.canonicalUrl?.trim() || path;
  const img = seo?.ogImageUrl?.trim() || image;
  const images = img ? [{ url: img }] : [{ url: DEFAULT_OG_IMAGE }];
  const hidden = noindex || !!seo?.noindex;
  return {
    // An admin title that already names the shop is used as written (no "| Kitabwalah" twice).
    title: seo?.title && /kitabwalah/i.test(seo.title) ? { absolute: t } : t,
    description: desc,
    alternates: { canonical },
    ...(seo?.keywords?.length ? { keywords: seo.keywords } : {}),
    openGraph: { type, title: t, description: desc, url: absoluteUrl(canonical), siteName: SITE_NAME, locale: "en_IN", images },
    twitter: { card: img ? "summary_large_image" : "summary", title: t, description: desc, images: images.map((i) => i.url) },
    robots: hidden ? { index: false, follow: true } : undefined,
  };
}

// ---------- SEO overrides + templates ----------

/** The `seo` block the API adds to product and category detail (backend feat/seo). Null = none set. */
export interface PublicSeo {
  title: string | null;
  description: string | null;
  h1: string | null;
  focusKeyword: string | null;
  keywords: string[];
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  noindex: boolean;
  internalLinks: { label: string; url: string }[];
  /** Categories only. */
  bottomContent?: string | null;
  faqs?: { question: string; answer: string }[];
}

/** Reads `seo` off an API object whether or not the backend sends it yet. */
export function seoOf(x: unknown): PublicSeo | null {
  const v = (x as { seo?: unknown } | null)?.seo;
  return v && typeof v === "object" ? (v as PublicSeo) : null;
}

/**
 * A search-friendly short form of a catalogue title. WordPress titles are long
 * keyword strings ("Lucent GK 2026 | Original Book with Hologram | For all exams"):
 * keep the first meaningful segment, then cap at `max` on a word boundary.
 */
export function shortTitle(raw: string, max = 60): string {
  const t = decodeEntities(raw).replace(/\s+/g, " ").trim();
  let head = t;
  for (const sep of [" | ", " || ", " – ", " - ", " ("]) {
    const i = head.indexOf(sep);
    if (i >= 20) head = head.slice(0, i);
  }
  if (head.length <= max) return head;
  const cut = head.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 20)).trimEnd()}…`;
}

/** Product <title> (layout adds "| Kitabwalah"): "{Short title} by {Author}", within ~60 chars. */
export function productTitle(p: Pick<ProductDetail, "title" | "author">): string {
  const author = p.author?.trim();
  const base = shortTitle(p.title, author ? 44 : 58);
  return author && !base.toLowerCase().includes(author.toLowerCase()) && base.length + author.length <= 56 ? `${base} by ${author}` : base;
}

/** Product meta description from real fields only (price, author, publisher, language, stock). */
export function productDescription(p: ProductDetail): string {
  const title = shortTitle(p.title, 80);
  const price = sellingPrice(p);
  const mrp = toNumber(p.regularPrice);
  const by = [p.author && `by ${p.author}`, p.publisher && `(${p.publisher}${p.language ? `, ${p.language}` : ""})`].filter(Boolean).join(" ");
  const offer = mrp > price ? ` for Rs. ${price.toFixed(0)} (MRP Rs. ${mrp.toFixed(0)}, ${Math.round(((mrp - price) / mrp) * 100)}% off)` : ` for Rs. ${price.toFixed(0)}`;
  const condition = p.condition === "used_condition" ? "used copy " : "";
  const stock = p.inStock ? "In stock." : "Currently out of stock.";
  const lead = `Buy ${condition}${title}${by ? ` ${by}` : ""} online${offer}. ${stock}`;
  const extra = plainText(p.shortDescription || p.description, 160);
  return plainText(extra ? `${lead} ${extra}` : `${lead} Order on Kitabwalah with delivery across India.`, 160);
}

/** Category <title>: "Buy {Name} Online" (+ page n). */
export function categoryTitle(name: string, page = 1): string {
  const n = decodeEntities(name).trim();
  const base = `Buy ${n} Online`;
  return page > 1 ? `${base}, page ${page}` : base;
}

/** Category meta description built from the real product count. */
export function categoryDescription(name: string, productCount: number, parentName?: string | null): string {
  const n = decodeEntities(name).trim();
  const count = productCount > 0 ? `${productCount} ` : "";
  const scope = parentName ? ` in ${decodeEntities(parentName)}` : "";
  return `Shop ${count}${n}${scope} on Kitabwalah. Compare MRP and our price, filter by author, publisher, language and rating, and order online with delivery across India.`;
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

/** Schema.org bookFormat from our binding text, when it says. */
function bookFormat(binding: string | null | undefined): string | undefined {
  const b = (binding ?? "").toLowerCase();
  if (/hard/.test(b)) return "https://schema.org/Hardcover";
  if (/paper|soft/.test(b)) return "https://schema.org/Paperback";
  if (/e-?book|digital|pdf/.test(b)) return "https://schema.org/EBook";
  return undefined;
}

export function productLd(p: ProductDetail): Ld {
  const title = decodeEntities(p.title);
  const price = sellingPrice(p);
  const images = p.images.map((i) => img(i.versions, "large")).filter(Boolean);
  const isbn = validIsbn((p as { isbn13?: string | null }).isbn13 ?? p.isbn);
  const gtin13 = isbn && isbn.length === 13 ? isbn : null;
  const seo = seoOf(p);
  const url = absoluteUrl(`/product/${p.slug}`);
  const book = isbn || p.author ? true : isBookProduct(p);
  const ld: Ld = {
    "@context": "https://schema.org",
    "@type": book ? ["Product", "Book"] : "Product",
    "@id": `${url}#product`,
    name: title,
    url,
    image: images,
    description: plainText(seo?.description || p.shortDescription || p.description, 500) || title,
    sku: p.sku ?? String(p.id),
    ...(isbn ? { isbn } : {}),
    ...(gtin13 ? { gtin13 } : {}),
    ...(p.publisher ? { brand: { "@type": "Brand", name: p.publisher } } : {}),
    ...(book && p.publisher ? { publisher: { "@type": "Organization", name: p.publisher } } : {}),
    ...(p.author ? { author: p.author.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean).map((name) => ({ "@type": "Person", name })) } : {}),
    ...(p.language ? { inLanguage: p.language } : {}),
    ...(book && p.pages ? { numberOfPages: p.pages } : {}),
    ...(book && p.edition ? { bookEdition: p.edition } : {}),
    ...(book && bookFormat(p.binding) ? { bookFormat: bookFormat(p.binding) } : {}),
    ...(p.categories?.length ? { category: decodeEntities(p.categories[p.categories.length - 1].name) } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: price.toFixed(2),
      availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: p.condition === "used_condition" ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: p.vendor?.storeName || SITE_NAME },
      // Real per-product return rule from the catalogue (returnable + window).
      hasMerchantReturnPolicy: p.returnable && p.returnWindow
        ? { "@type": "MerchantReturnPolicy", applicableCountry: "IN", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: p.returnWindow }
        : p.returnable === false
          ? { "@type": "MerchantReturnPolicy", applicableCountry: "IN", returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" }
          : undefined,
    },
  };
  const count = p.rating?.count ?? 0;
  const avg = toNumber(p.rating?.average);
  if (count > 0 && avg > 0) {
    ld.aggregateRating = { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: count, bestRating: 5, worstRating: 1 };
  }
  const reviews = (p.reviews?.items ?? []).filter((r) => r.rating > 0).slice(0, 5);
  if (reviews.length) {
    ld.review = reviews.map((r) => ({
      "@type": "Review",
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
      author: { "@type": "Person", name: (r as { reviewerName?: string | null }).reviewerName || "Kitabwalah customer" },
      ...((r as { content?: string | null }).content ? { reviewBody: plainText((r as { content?: string | null }).content, 500) } : {}),
      ...((r as { createdAt?: string }).createdAt ? { datePublished: (r as { createdAt?: string }).createdAt } : {}),
    }));
  }
  return ld;
}

/** FAQPage for questions the shop actually wrote (category SEO FAQs). Null when none. */
export function faqLd(faqs: { question: string; answer: string }[] | null | undefined): Ld | null {
  const list = (faqs ?? []).filter((f) => f.question?.trim() && f.answer?.trim());
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((f) => ({ "@type": "Question", name: f.question.trim(), acceptedAnswer: { "@type": "Answer", text: plainText(f.answer, 2000) } })),
  };
}
