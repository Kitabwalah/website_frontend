/** Public runtime configuration. Every value has a production default so a
 *  missing env var never breaks the site; override in Amplify env settings. */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "https://api.kitabwalah.com").replace(/\/+$/, "");
/**
 * Base for API calls made from the browser. With NEXT_PUBLIC_API_PROXY=1 the
 * browser calls /kwapi on this site and Next forwards to the API (no CORS
 * needed; for local development and previews). Leave it off in production:
 * proxied calls all reach the API from this server's IP, so per-IP rate limits
 * (OTP: 5 a minute) would be shared by every visitor.
 */
export const BROWSER_API_BASE = process.env.NEXT_PUBLIC_API_PROXY === "1" ? "/kwapi" : API_BASE;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kitabwalah.com").replace(/\/+$/, "");
export const SITE_NAME = "Kitabwalah";
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? ""; // digits only, e.g. 9198xxxxxxx. Empty hides the button.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? ""; // GA4 measurement id; empty disables analytics.
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""; // Cloudflare Turnstile (free); empty = honeypot only.
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.ak.kitabwalah.com";

/** Revalidation windows (seconds) for server-rendered catalogue pages. */
export const REVALIDATE = {
  home: 120,
  category: 300,
  product: 300,
  static: 3600,
  sitemap: 3600,
} as const;
