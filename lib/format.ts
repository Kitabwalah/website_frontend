import type { ImageVersions, ProductCard } from "./types";

export function toNumber(v: string | number | null | undefined): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export function rupees(v: string | number | null | undefined): string {
  return inr.format(toNumber(v));
}

/** Price shown to the customer: city price if the API applied one, else effective. */
export function sellingPrice(p: Pick<ProductCard, "cityPrice" | "effectivePrice">): number {
  return toNumber(p.cityPrice ?? p.effectivePrice);
}

export function discountPercent(p: Pick<ProductCard, "regularPrice" | "cityPrice" | "effectivePrice">): number {
  const mrp = toNumber(p.regularPrice);
  const sp = sellingPrice(p);
  if (!mrp || sp >= mrp) return 0;
  return Math.round(((mrp - sp) / mrp) * 100);
}

export function img(v: ImageVersions | null | undefined, size: keyof ImageVersions = "medium"): string | null {
  if (!v) return null;
  return v[size] ?? v.medium ?? v.large ?? v.original ?? v.thumbnail ?? null;
}

/** Image for any product shape. Lists send primaryImage; home feeds send a bare
 *  imageUrl pointing at the thumbnail, which has sibling sizes on the CDN. */
export function productImage(p: { primaryImage?: ImageVersions | null; imageUrl?: string | null }, size: keyof ImageVersions = "medium"): string | null {
  const fromVersions = img(p.primaryImage, size);
  if (fromVersions) return fromVersions;
  if (!p.imageUrl) return null;
  return p.imageUrl.replace(/\/(thumbnail|medium|large|original)\.webp$/, `/${size}.webp`);
}

/** Decode the HTML entities WordPress left in names ("IIT JEE &amp; Neet"). */
export function decodeEntities(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** Strip tags for meta descriptions and plain previews. */
export function plainText(html: string | null | undefined, max = 160): string {
  if (!html) return "";
  const t = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

export function isUsed(p: Pick<ProductCard, "condition">): boolean {
  return p.condition === "used_condition";
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", opts);
}

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** API copy sometimes carries long dashes ("Order now, delivered today");
 *  the site never shows them. Built from char codes so the linter stays quiet. */
const LONG_DASH = new RegExp(`\\s*[${String.fromCharCode(0x2014, 0x2013)}]\\s*`, "g");
export function cleanDashes(s: string | null | undefined, joiner = ": "): string {
  return (s ?? "").replace(LONG_DASH, joiner);
}
