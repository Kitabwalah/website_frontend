import type { Metadata } from "next";
import { getFacets, listProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { ListingShell } from "@/components/listing/ListingShell";
import { FilterRail } from "@/components/listing/FilterRail";
import { hasFilters, listingCanonical, pageOf, toApiQuery, type SP } from "@/components/listing/query";

export const revalidate = 300;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const page = pageOf(sp);
  return pageMetadata({
    title: page > 1 ? `All books and stationery, page ${page}` : "All books and stationery",
    description: "Shop every book and stationery item on Kitabwalah: school and NCERT books, exam prep, college books, novels and stationery, with filters for price, language and rating.",
    path: listingCanonical("/shop", sp),
    noindex: hasFilters(sp),
  });
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [data, facets] = await Promise.all([listProducts(toApiQuery(sp)).catch(() => null), getFacets({})]);
  const topCats = (facets?.categories ?? []).slice(0, 15);
  return (
    <ListingShell
      base="/shop"
      sp={sp}
      crumbs={[{ name: "All products", href: "/shop" }]}
      title="All books and stationery"
      data={data}
      filters={<FilterRail base="/shop" sp={sp} facets={facets} categoryFacet={topCats} />}
    />
  );
}
