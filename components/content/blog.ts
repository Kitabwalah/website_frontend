import "server-only";
/**
 * Blog posts migrated from WordPress. The backend serves them at
 * GET /content/posts (paginated) and GET /content/posts/:slug once the backend
 * workstream ships them; until then every read returns empty and the pages
 * show an empty state. Field names are read defensively.
 */
import { api, ApiError } from "@/lib/api";

export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string | null;
  image: string | null;
  publishedAt: string | null;
  author: string | null;
}
export interface Post extends PostSummary {
  html: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: string | null;
}

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);

function toSummary(r: Raw): PostSummary | null {
  const slug = str(r.slug);
  const title = str(r.title);
  if (!slug || !title) return null;
  const img = r.coverImage ?? r.featuredImage ?? r.imageUrl ?? r.image;
  const image = typeof img === "string" ? img : img && typeof img === "object" ? str((img as Raw).large ?? (img as Raw).medium ?? (img as Raw).url ?? (img as Raw).original) : null;
  const author = typeof r.author === "string" ? r.author : r.author && typeof r.author === "object" ? str((r.author as Raw).name) : str(r.authorName);
  return { slug, title, excerpt: str(r.excerpt), image, publishedAt: str(r.publishedAt ?? r.published_at ?? r.createdAt), author };
}

export async function listPosts(page = 1, limit = 12): Promise<{ items: PostSummary[]; totalPages: number }> {
  try {
    const d = await api<Raw[] | { items?: Raw[]; posts?: Raw[]; totalPages?: number }>("/content/posts", { query: { page, limit }, revalidate: 600, tags: ["posts"] });
    const rows = Array.isArray(d) ? d : d?.items ?? d?.posts ?? [];
    return { items: rows.map(toSummary).filter((x): x is PostSummary => !!x), totalPages: Array.isArray(d) ? 1 : Number(d?.totalPages) || 1 };
  } catch {
    return { items: [], totalPages: 0 };
  }
}

export async function getPost(slug: string): Promise<Post | null> {
  try {
    const r = await api<Raw>(`/content/posts/${encodeURIComponent(slug)}`, { revalidate: 600, tags: [`post:${slug}`] });
    const s = r && toSummary(r);
    const html = str(r?.content ?? r?.html ?? r?.body);
    if (!s || !html) return null;
    return { ...s, html, metaTitle: str(r.metaTitle), metaDescription: str(r.metaDescription), updatedAt: str(r.updatedAt) };
  } catch (e) {
    if (e instanceof ApiError && e.status >= 500) throw e;
    return null;
  }
}
