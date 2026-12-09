import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import { getCategory, getFacets, listProducts } from "@/lib/catalog";
import { REVALIDATE } from "@/lib/config";
import { decodeEntities, plainText } from "@/lib/format";
import { sanitize } from "@/lib/sanitize";
import type { Banner, Category } from "@/lib/types";
import { pageMetadata, type Crumb } from "@/lib/seo";
import { ListingShell } from "@/components/listing/ListingShell";
import { FilterRail, type SubLink } from "@/components/listing/FilterRail";
import { hasFilters, listingCanonical, pageOf, toApiQuery, type SP } from "@/components/listing/query";
import { BannerCarousel } from "@/components/home/BannerCarousel";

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
  const name = decodeEntities(cat.name);
  const page = pageOf(sp);
  return pageMetadata({
    title: page > 1 ? `${name} books online, page ${page}` : `${name}: buy online`,
    description: plainText(cat.description) || `Shop ${name} on Kitabwalah. Compare prices, filter by price, language and rating, and order online with delivery across India.`,
    path: listingCanonical(pathFor(cat), sp),
    image: cat.imageUrl,
    noindex: hasFilters(sp),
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
      top={
        <>
          {banners.length ? <div className="mb-3"><BannerCarousel banners={banners} label={`${name} offers`} compact /></div> : null}
          {cat.children?.length ? (
            <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden">
              {cat.children.map((c) => (
                <li key={c.id} className="shrink-0">
                  <Link prefetch={false} href={`/product-category/${cat.slug}/${c.slug}`} className="inline-flex h-8 items-center rounded-sm border border-line-strong bg-surface px-3 text-[12px] font-semibold text-ink-2 hover:border-ink-3 hover:text-ink">
                    {decodeEntities(c.name)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      }
      filters={<FilterRail base={base} sp={sp} facets={facets} subLinks={subLinks} subTitle={subTitle} />}
      bottom={
        description ? (
          <section className="rounded-sm border border-line bg-surface p-4">
            <h2 className="mb-2 text-[16px] font-extrabold text-ink">About {name}</h2>
            <div className="prose-kw text-[14px]" dangerouslySetInnerHTML={{ __html: description }} />
          </section>
        ) : null
      }
    />
  );
}
