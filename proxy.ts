/**
 * WordPress -> Next.js URL migration (Next 16 Proxy, Node runtime).
 *
 * data/wp-redirects.json maps every URL the old kitabwalah.com (Yoast
 * sitemaps, 2026-12-09) published to its new home: 301 to the matching
 * product / category / page, or 410 Gone when the item no longer exists.
 * Built by data/build-wp-redirects.py; re-run it right before the DNS switch
 * so products added or renamed since are matched.
 *
 * Also handled here: WordPress system paths (410), old Yoast sitemap URLs
 * (301 to /sitemap.xml) and WordPress query URLs (?p=, ?product=, ?s=).
 *
 * Needs `skipTrailingSlashRedirect: true` in next.config.ts so old "/x/" links
 * resolve in one hop (otherwise Next adds a 308 to "/x" first); trailing
 * slashes are then removed here.
 *
 * Runs AFTER next.config.ts redirects (those win for the same path). The work
 * per request is one Map lookup, so the matcher can stay broad.
 */
import { NextResponse, type NextRequest } from "next/server";
import entries from "./data/wp-redirects.json";

interface Entry {
  from: string;
  to: string | null;
  status: 301 | 410;
  confidence: number;
}

/** Decoded, lower-case, no trailing slash ("/" stays "/"). */
function keyOf(path: string): string {
  let p = path;
  try {
    p = decodeURIComponent(path);
  } catch {
    /* keep raw */
  }
  p = p.toLowerCase().replace(/\/{2,}/g, "/");
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

function safeDecode(p: string): string {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

const MAP = new Map<string, Entry>();
for (const e of entries as Entry[]) MAP.set(keyOf(e.from), e);

/** WordPress-only paths with no successor. */
const GONE_PREFIXES = ["/wp-admin", "/wp-login.php", "/wp-json", "/xmlrpc.php", "/wp-content/plugins", "/wp-content/themes", "/elementor-hf/", "/bookory-breadcrumb/", "/book-author/", "/feed", "/comments/feed", "/compare", "/dashboard", "/store-manager"];

/** Yoast / core WordPress sitemap files. */
const OLD_SITEMAP = /^\/(sitemap_index|wp-sitemap|sitemap-index|[a-z0-9_-]+-sitemap\d*)\.xml$/;

function encodePath(path: string): string {
  return path
    .split("/")
    .map((s) => encodeURIComponent(s))
    .join("/");
}

function redirect(req: NextRequest, to: string): NextResponse {
  const [path, query] = to.split("?");
  const url = new URL(encodePath(path), req.nextUrl.origin);
  if (query) url.search = query;
  return NextResponse.redirect(url, 301);
}

function gone(): NextResponse {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>This page is no longer available | Kitabwalah</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 20px;line-height:1.5"><h1 style="font-size:22px">This page is no longer available</h1><p>The item you were looking for has been removed from Kitabwalah.</p><p><a href="/shop">Browse all books and stationery</a> or <a href="/search">search the shop</a>.</p></body></html>`;
  return new NextResponse(html, {
    status: 410,
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}

export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // WordPress query URLs on the home page.
  if (pathname === "/" && searchParams.size) {
    const product = searchParams.get("product");
    if (product) return redirect(req, `/product/${product}`);
    const s = searchParams.get("s");
    if (s !== null) return NextResponse.redirect(new URL(`/search?q=${encodeURIComponent(s)}`, req.nextUrl.origin), 302);
    if (searchParams.has("p") || searchParams.has("page_id") || searchParams.has("add-to-cart")) return redirect(req, "/");
    return NextResponse.next();
  }

  const key = keyOf(pathname);
  const hit = MAP.get(key);
  if (hit) {
    if (hit.status === 410 || !hit.to) return gone();
    if (keyOf(hit.to) !== key || safeDecode(pathname) !== hit.to) return redirect(req, hit.to);
    return NextResponse.next();
  }

  if (OLD_SITEMAP.test(key) && key !== "/sitemap.xml") return redirect(req, "/sitemap.xml");
  if (GONE_PREFIXES.some((p) => key === p || key.startsWith(p.endsWith("/") ? p : `${p}/`))) return gone();
  // WordPress pagination: /product-category/x/page/2 -> /product-category/x?page=2
  const paged = /^(\/product-category\/.+)\/page\/(\d{1,4})$/.exec(key);
  if (paged) return redirect(req, `${MAP.get(paged[1])?.to ?? paged[1]}?page=${paged[2]}`);
  // /product/<slug>/feed and similar WordPress endpoints under a real URL.
  if (/\/(feed|amp|embed)$/.test(key) && key.split("/").length > 2) return redirect(req, key.replace(/\/(feed|amp|embed)$/, ""));

  // Old WordPress links end in "/". With skipTrailingSlashRedirect in next.config.ts the map above
  // answers them in one hop; everything else gets the slash removed here (one 301, like Next's own 308).
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.replace(/\/+$/, "");
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  // Everything except Next internals, our API proxy and static asset files (.xml stays in: old sitemaps).
  matcher: ["/((?!_next/|kwapi/|api/|brand/|fonts/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|css|js|map|woff2?|txt|json)$).*)"],
};
