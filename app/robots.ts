import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

/**
 * Crawl rules. Private and transactional pages, on-site search results and
 * filter/sort permutations are kept out of the crawl budget; category
 * pagination (?page=) stays crawlable. Old WordPress paths are NOT blocked:
 * crawlers must reach them to see their 301/410 (proxy.ts).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/cart",
          "/checkout",
          "/account",
          "/order/",
          "/print/orders",
          "/support/",
          "/search",
          "/kwapi/",
          "/api/",
          "/*?*sort=",
          "/*?*min=",
          "/*?*max=",
          "/*?*rating=",
          "/*?*author=",
          "/*?*publisher=",
          "/*?*language=",
          "/*?*instock=",
          "/*?*condition=",
          "/*?*discount=",
          "/*?*cat=",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
