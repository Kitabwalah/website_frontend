import "server-only";
/**
 * Static pages: the admin-managed version (GET /catalog/pages) when one is
 * published, else the approved copy bundled from the app. Same matching rules
 * as the app's useStaticPage hook.
 */
import { api, apiOrNull } from "@/lib/api";
import { REVALIDATE } from "@/lib/config";
import { POLICIES, type PolicyKind } from "./policyText";

interface PageSummary {
  slug: string;
  title: string;
}
export interface CmsPage {
  title: string;
  slug: string;
  content: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  updatedAt?: string | null;
}

const MATCHERS: Record<PolicyKind | "faq", { slugs: string[]; title: RegExp }> = {
  terms: { slugs: ["terms", "terms-and-conditions", "terms-conditions", "terms-of-use", "terms-of-service"], title: /terms/i },
  privacy: { slugs: ["privacy", "privacy-policy"], title: /privacy/i },
  refund: { slugs: ["refund", "refund-policy", "return-policy", "returns", "cancellation-and-refund-policy", "refund-and-cancellation"], title: /refund|return|cancellation/i },
  shipping: { slugs: ["shipping", "shipping-policy", "delivery", "delivery-policy"], title: /shipping|delivery/i },
  about: { slugs: ["about", "about-us"], title: /about/i },
  faq: { slugs: ["faq", "faqs", "help"], title: /faq|frequently asked/i },
};

/** Our URL slugs (WordPress names kept) to the bundled document. */
export const PAGE_SLUGS: Record<string, { kind: PolicyKind; title?: string; canonical?: string }> = {
  "about-us": { kind: "about" },
  "privacy-policy": { kind: "privacy" },
  "terms-and-conditions": { kind: "terms" },
  "refund-policy": { kind: "refund" },
  "shipping-policy": { kind: "shipping" },
  "delivery-return": { kind: "shipping", title: "Delivery and returns", canonical: "/pages/shipping-policy" },
};

/** Old WordPress slugs that now live at another address. */
export const PAGE_ALIASES: Record<string, string> = {
  "privacy-policy-2": "/pages/privacy-policy",
  "terms-and-conditions-of-kitabwalah-com": "/pages/terms-and-conditions",
  "cancellation-and-refund-policy": "/pages/refund-policy",
  "refund_returns": "/pages/refund-policy",
  "delivery-return-2": "/pages/delivery-return",
  "about": "/pages/about-us",
  "our-contacts": "/contact",
  "contact-us": "/contact",
  "faq": "/faq",
  "faqs": "/faq",
};

async function listPages(): Promise<PageSummary[]> {
  try {
    const r = await api<PageSummary[] | { items: PageSummary[] }>("/catalog/pages", { revalidate: REVALIDATE.static, tags: ["static-pages"] });
    return Array.isArray(r) ? r : r?.items ?? [];
  } catch {
    return [];
  }
}

function findSlug(pages: PageSummary[], kind: PolicyKind | "faq"): string | null {
  const { slugs, title } = MATCHERS[kind];
  for (const s of slugs) if (pages.some((p) => p.slug === s)) return s;
  return pages.find((p) => title.test(p.title))?.slug ?? null;
}

export async function getCmsPage(slug: string): Promise<CmsPage | null> {
  try {
    const p = await apiOrNull<CmsPage>(`/catalog/pages/${encodeURIComponent(slug)}`, { revalidate: REVALIDATE.static, tags: ["static-pages"] });
    return p && p.content?.trim() ? p : null;
  } catch {
    return null;
  }
}

/** The admin version of a policy or FAQ, or null to use the bundled copy. */
export async function getAdminPage(kind: PolicyKind | "faq"): Promise<CmsPage | null> {
  const slug = findSlug(await listPages(), kind);
  return slug ? getCmsPage(slug) : null;
}

export async function resolvePage(slug: string): Promise<{ title: string; description: string; html: string; canonical: string; updatedAt?: string | null } | null> {
  const known = PAGE_SLUGS[slug];
  if (known) {
    const doc = POLICIES[known.kind];
    const admin = await getAdminPage(known.kind);
    return {
      title: known.title ?? admin?.metaTitle ?? admin?.title ?? doc.title,
      description: admin?.metaDescription ?? doc.description,
      html: admin?.content ?? doc.html,
      canonical: known.canonical ?? `/pages/${slug}`,
      updatedAt: admin?.updatedAt,
    };
  }
  // Any other page an admin publishes from the portal.
  const cms = await getCmsPage(slug);
  if (!cms) return null;
  return { title: cms.metaTitle ?? cms.title, description: cms.metaDescription ?? "", html: cms.content, canonical: `/pages/${slug}`, updatedAt: cms.updatedAt };
}
