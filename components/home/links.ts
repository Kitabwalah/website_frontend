import type { Banner, BrandTile } from "@/lib/types";

/** Where a banner / brand tile goes. Null = not clickable. */
export function actionHref(b: Pick<Banner, "actionType" | "actionValue"> & { resolvedSlug?: string | null }): string | null {
  const v = (b.actionValue ?? "").trim();
  switch (b.actionType) {
    case "category": {
      const slug = b.resolvedSlug || (/^\d+$/.test(v) ? "" : v);
      if (!slug) return null;
      // The old Same Day category is now its own page.
      return slug === "same-day" ? "/same-day" : `/product-category/${slug}`;
    }
    case "product": {
      const slug = b.resolvedSlug || (/^\d+$/.test(v) ? "" : v);
      return slug ? `/product/${slug}` : null;
    }
    case "search":
      return v ? `/search?q=${encodeURIComponent(v)}` : null;
    case "url": {
      if (!v) return null;
      if (v.startsWith("/")) return v;
      try {
        const u = new URL(v);
        if (u.protocol !== "https:" && u.protocol !== "http:") return null;
        if (/(^|\.)kitabwalah\.com$/.test(u.hostname)) return `${u.pathname}${u.search}`;
        return u.toString();
      } catch {
        return null;
      }
    }
    default:
      return null;
  }
}

export function brandHref(t: BrandTile): string | null {
  return actionHref({ actionType: t.actionType, actionValue: t.actionValue });
}
