import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFacets, getStores, listProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { ListingShell } from "@/components/listing/ListingShell";
import { FilterRail } from "@/components/listing/FilterRail";
import { Icon } from "@/components/ui/Icon";
import { hasFilters, listingCanonical, pageOf, toApiQuery, type SP } from "@/components/listing/query";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

async function findStore(slug: string) {
  const stores = await getStores();
  return stores.find((s) => s.storeSlug === decodeURIComponent(slug)) ?? null;
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<SP> }): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const store = await findStore(slug);
  if (!store) return { title: "Store not found", robots: { index: false } };
  const page = pageOf(sp);
  return pageMetadata({
    title: page > 1 ? `${store.storeName} store, page ${page}` : `${store.storeName} store`,
    description: `Shop books and products sold by ${store.storeName} on Kitabwalah.`,
    path: listingCanonical(`/store/${store.storeSlug}`, sp),
    image: store.storeLogo,
    noindex: hasFilters(sp),
  });
}

export default async function StorePage({ params, searchParams }: { params: Params; searchParams: Promise<SP> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const store = await findStore(slug);
  if (!store) notFound();
  const base = `/store/${store.storeSlug}`;
  const [data, facets] = await Promise.all([listProducts({ ...toApiQuery(sp), vendorId: store.id }).catch(() => null), getFacets({ vendorId: store.id })]);
  return (
    <ListingShell
      base={base}
      sp={sp}
      crumbs={[{ name: "Stores", href: "/stores" }, { name: store.storeName, href: base }]}
      title={
        <span className="flex items-center gap-2">
          <Icon name="store" size={22} />
          {store.storeName}
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          {store.isVerified ? <span className="rounded-md bg-ok-ground px-1.5 py-0.5 text-[11px] font-bold text-ok">Verified</span> : null}
        </span>
      }
      data={data}
      filters={<FilterRail base={base} sp={sp} facets={facets} categoryFacet={(facets?.categories ?? []).slice(0, 15)} />}
    />
  );
}
