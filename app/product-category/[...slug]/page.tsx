import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import { getCategory, getFacets, listProducts } from "@/lib/catalog";
import { REVALIDATE } from "@/lib/config";
import { decodeEntities, plainText } from "@/lib/format";
import { sanitize } from "@/lib/sanitize";
import type { Banner, Category } from "@/lib/types";
import { categoryDescription, categoryTitle, pageMetadata, seoOf, type Crumb } from "@/lib/seo";
import { ListingShell } from "@/components/listing/ListingShell";
import { CategoryHero } from "@/components/listing/CategoryHero";
import { FilterRail, type SubLink } from "@/components/listing/FilterRail";
import { hasFilters, listingCanonical, pageOf, toApiQuery, type SP } from "@/components/listing/query";

export const revalidate = 300;

type Params = Promise<{ slug: string[] }>;

/** WordPress used /product-category/parent/child; our slug is the last segment. */
function lastSlug(segments: string[]): string {
  return decodeURIComponent(segments[segments.length - 1] ?? "").toLowerCase();
}

function pathFor(cat: Category): string {
  return cat.parent ? `/product-category/${cat.parent.slug}/${cat.slug}` : `/product-category/${cat.slug}`;
}

async function categoryBanners(slug: string): Promise<Banner[]> {
  try {
    const r = await api<Banner[]>("/catalog/banners", { query: { placement: "category", categorySlug: slug }, revalidate: REVALIDATE.category });
    return Array.isArray(r) ? r : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<SP> }): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cat = await getCategory(lastSlug(slug));
  if (!cat) return { title: "Category not found", robots: { index: false } };
  const page = pageOf(sp);
  const seo = seoOf(cat);
  return pageMetadata({
    title: categoryTitle(cat.name, page),
    description: plainText(cat.description) || categoryDescription(cat.name, cat.productCount, cat.parent?.name),
    path: listingCanonical(pathFor(cat), sp),
    image: cat.imageUrl,
    noindex: hasFilters(sp),
    // Admin title/description apply to page 1 only; later pages keep the numbered template.
    seo: seo && page > 1 ? { ...seo, title: null, description: null } : seo,
  });
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<SP> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const s = lastSlug(slug);
  const cat = await getCategory(s);
  if (!cat) notFound();

  const base = `/product-category/${slug.map((x) => encodeURIComponent(decodeURIComponent(x))).join("/")}`;
  const [data, facets, parent, banners] = await Promise.all([
    listProducts({ ...toApiQuery(sp), categorySlug: cat.slug }).catch(() => null),
    getFacets({ categorySlug: cat.slug }),
    cat.parent && !(cat.children?.length) ? getCategory(cat.parent.slug) : Promise.resolve(null),
    categoryBanners(cat.slug),
  ]);

  const counts = new Map((facets?.categories ?? []).map((c) => [c.slug, c.count]));
  const name = decodeEntities(cat.name);
  let subLinks: SubLink[] = [];
  let subTitle = "Categories";
  if (cat.children?.length) {
    subLinks = cat.children.map((c) => ({ name: c.name, href: `/product-category/${cat.slug}/${c.slug}`, count: counts.get(c.slug) }));
    subTitle = `In ${name}`;
  } else if (parent?.children?.length) {
    subLinks = [
      { name: `All ${decodeEntities(parent.name)}`, href: `/product-category/${parent.slug}` },
      ...parent.children.map((c) => ({ name: c.name, href: `/product-category/${parent.slug}/${c.slug}`, active: c.slug === cat.slug })),
    ];
    subTitle = decodeEntities(parent.name);
  }

  const crumbs: Crumb[] = [];
  if (cat.parent) crumbs.push({ name: decodeEntities(cat.parent.name), href: `/product-category/${cat.parent.slug}` });
  crumbs.push({ name, href: pathFor(cat) });

  const description = sanitize(cat.description);

  return (
    <ListingShell
      base={base}
      sp={sp}
      crumbs={crumbs}
      title={name}
      data={data}
      hero={<CategoryHero cat={cat} poster={banners[0] ?? null} total={data?.total ?? 0} base={pathFor(cat)} />}
      filters={<FilterRail base={base} sp={sp} facets={facets} subLinks={subLinks} subTitle={subTitle} />}
      bottom={
        description ? (
          <section /* slop-ok[rounded]: brief v3 §6.1 r-lg card */ className="rounded-lg bg-surface p-5 sm:p-6">
            <h2 className="mb-2 text-[21px] font-semibold leading-[26px] text-ink">About {name}</h2>
            <div className="prose-kw text-[15px]" dangerouslySetInnerHTML={{ __html: description }} />
          </section>
        ) : null
      }
    />
  );
}
