/**
 * Static art (illustrations, Lottie, brand files) is served from the backend's
 * public CDN, like product images, so the website bundle stays light.
 *
 * NEXT_PUBLIC_ASSET_BASE = https://images.kitabwalah.com/static/web once the
 * files are uploaded (backend/scripts/deploy/kw-10dec-web-static-assets.sh).
 * Until it is set, the same paths are served from /public as a fallback.
 */
export const ASSET_BASE = (process.env.NEXT_PUBLIC_ASSET_BASE ?? "").replace(/\/+$/, "");

/** `asset("/illustrations/print/hero-print.webp")` -> CDN URL (or the local path). */
export function asset(path: string): string {
  return `${ASSET_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}
