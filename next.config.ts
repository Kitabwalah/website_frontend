import type { NextConfig } from "next";

const API = process.env.NEXT_PUBLIC_API_BASE ?? "https://api.kitabwalah.com";

// Content-Security-Policy. Razorpay checkout runs in an iframe from its own
// domains; Typesense is reached through our API, never directly.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://www.googletagmanager.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.kitabwalah.com https://*.amazonaws.com https://www.google-analytics.com https://*.razorpay.com",
  "font-src 'self' data:",
  `connect-src 'self' ${API} https://*.razorpay.com https://www.google-analytics.com https://*.analytics.google.com https://nominatim.openstreetmap.org`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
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
  // Separate build dirs let parallel workstreams build without clobbering each other.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.kitabwalah.com" },
      { protocol: "https", hostname: "**.amazonaws.com" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Old WordPress duplicates that Google still has indexed.
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/index.php/:path*", destination: "/:path*", permanent: true },
      { source: "/shop/page/:n", destination: "/shop?page=:n", permanent: true },
      { source: "/my-account", destination: "/account", permanent: true },
      { source: "/my-account/:path*", destination: "/account", permanent: true },
    ];
  },
};

export default nextConfig;
