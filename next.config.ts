import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";

// One id per build (written by the prebuild script, or the commit on Amplify).
// With it, a tab still running an older build does a full reload on its next
// navigation instead of loading chunks that no longer exist ("module factory
// is not available").
const deploymentId =
  process.env.NEXT_DEPLOYMENT_ID ||
  process.env.AWS_COMMIT_ID?.slice(0, 12) ||
  (existsSync(".deployment-id") ? readFileSync(".deployment-id", "utf8").trim() : undefined);

const API = process.env.NEXT_PUBLIC_API_BASE ?? "https://api.kitabwalah.com";

// Content-Security-Policy. Razorpay checkout runs in an iframe from its own
// domains; Typesense is reached through our API, never directly.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://*.razorpay.com https://www.googletagmanager.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.kitabwalah.com https://*.amazonaws.com https://www.google-analytics.com https://*.razorpay.com",
  "font-src 'self' data:",
  `connect-src 'self' ${API} https://images.kitabwalah.com https://*.razorpay.com https://www.google-analytics.com https://*.analytics.google.com https://nominatim.openstreetmap.org`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com https://challenges.cloudflare.com https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.razorpay.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self)" },
];

const nextConfig: NextConfig = {
  deploymentId,
  // Separate build dirs let parallel workstreams build without clobbering each other.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // proxy.ts handles old WordPress URLs (many end in "/") in one hop.
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.kitabwalah.com" },
      { protocol: "https", hostname: "**.amazonaws.com" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    // Long-lived caching for fingerprinted and static assets, so CDN edges absorb
    // ad-driven traffic spikes; HTML/ISR caching is set by Next per route.
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/_next/static/:path*", headers: immutable },
      { source: "/illustrations/:path*", headers: immutable },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      { source: "/lottie/:path*", headers: immutable },
    ];
  },
  async rewrites() {
    // Dev/preview API proxy, used only when NEXT_PUBLIC_API_PROXY=1 (see lib/config.ts).
    return process.env.NEXT_PUBLIC_API_PROXY === "1" ? [{ source: "/kwapi/:path*", destination: `${API}/:path*` }] : [];
  },
  async redirects() {
    return [
      // Old WordPress duplicates that Google still has indexed.
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/index.php/:path*", destination: "/:path*", permanent: true },
      { source: "/shop/page/:n", destination: "/shop?page=:n", permanent: true },
      { source: "/my-account", destination: "/account", permanent: true },
      // WordPress page slugs
      { source: "/about-us", destination: "/pages/about-us", permanent: true },
      { source: "/privacy-policy-2", destination: "/pages/privacy-policy", permanent: true },
      { source: "/privacy-policy", destination: "/pages/privacy-policy", permanent: true },
      { source: "/terms-and-conditions-of-kitabwalah-com", destination: "/pages/terms-and-conditions", permanent: true },
      { source: "/cancellation-and-refund-policy", destination: "/pages/refund-policy", permanent: true },
      { source: "/delivery-return", destination: "/pages/shipping-policy", permanent: true },
      { source: "/delivery-return-2", destination: "/pages/shipping-policy", permanent: true },
      { source: "/our-contacts", destination: "/contact", permanent: true },
      { source: "/printing-services", destination: "/print", permanent: true },
      { source: "/track-order/:path*", destination: "/track-order", permanent: false },
      { source: "/wishlist/:path*", destination: "/account/wishlist", permanent: true },
      { source: "/donate-sell-used-books", destination: "/used-books/sell", permanent: true },
      { source: "/vendor-register", destination: "/sell", permanent: true },
      { source: "/vendor-membership", destination: "/sell", permanent: true },
      { source: "/store-listing", destination: "/stores", permanent: true },
      { source: "/books", destination: "/shop", permanent: true },
      { source: "/product-tag/:tag", destination: "/search?q=:tag", permanent: true },
      { source: "/available-city/:city", destination: "/shop", permanent: true },
      { source: "/my-account/:path*", destination: "/account", permanent: true },
    ];
  },
};

export default nextConfig;
