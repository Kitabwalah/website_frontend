/** Tiny XML writers for the sitemap index and child sitemaps (with image extension). */
import { SITE_URL } from "@/lib/config";

export function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

/** Absolute URL with each path segment percent-encoded once (Hindi slugs included). */
export function siteUrl(path: string): string {
  const encoded = path
    .split("/")
    .map((seg) => {
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch {
        return encodeURIComponent(seg);
      }
    })
    .join("/");
  return `${SITE_URL}${encoded.startsWith("/") ? encoded : `/${encoded}`}`;
}

export interface UrlEntry {
  loc: string;
  lastmod?: string | Date | null;
  images?: string[];
}

function iso(d: string | Date | null | undefined): string | null {
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

export function urlset(entries: UrlEntry[]): string {
  const body = entries
    .map((e) => {
      const lm = iso(e.lastmod);
      const imgs = (e.images ?? []).slice(0, 10).map((u) => `<image:image><image:loc>${xmlEscape(u)}</image:loc></image:image>`).join("");
      return `<url><loc>${xmlEscape(e.loc)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}${imgs}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>`;
}

export function sitemapIndex(children: { loc: string; lastmod?: string | Date | null }[]): string {
  const body = children
    .map((c) => {
      const lm = iso(c.lastmod);
      return `<sitemap><loc>${xmlEscape(c.loc)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}</sitemap>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>`;
}

export function xmlResponse(xml: string, status = 200): Response {
  return new Response(xml, {
    status,
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}

/** Most recent of a list of dates (for an index entry's lastmod). */
export function latest(dates: (string | Date | null | undefined)[]): string | null {
  let best = 0;
  for (const d of dates) {
    const t = d ? new Date(d).getTime() : 0;
    if (t > best) best = t;
  }
  return best ? new Date(best).toISOString() : null;
}
