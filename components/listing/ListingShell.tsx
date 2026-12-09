import { Suspense, type ReactNode } from "react";
import type { ProductCard as P, Paged } from "@/lib/types";
import { Container, EmptyState } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemListLd, type Crumb } from "@/lib/seo";
import { FILTER_KEYS, hasFilters, type SP } from "./query";
import { SortList, SortTabs, sortLabel } from "./SortTabs";
import { Pagination } from "./Pagination";
import { ProductGrid } from "./ProductGrid";
import { MobileSheets } from "./MobileSheets";
import { ActiveFilters } from "./ActiveFilters";

/** Shared layout for every product listing: breadcrumb, heading + count,
 *  filter rail (desktop) / sheets (mobile), sort tabs, grid, pagination. */
export function ListingShell({
  base,
  sp,
  crumbs,
  title,
  intro,
  data,
  filters,
  search = false,
  top,
  bottom,
  emptyAction,
  sortable = true,
  hero,
  emptyTitle,
  emptyBody,
}: {
  base: string;
  sp: SP;
  crumbs: Crumb[];
  title: ReactNode;
  intro?: ReactNode;
  data: Paged<P> | null;
  filters: ReactNode;
  search?: boolean;
  /** Above the results (subcategory chips, banners). */
  top?: ReactNode;
  /** Full-width block above filters and results (category poster hero). */
  hero?: ReactNode;
  /** Below the results (category description / SEO text). */
  bottom?: ReactNode;
  emptyAction?: ReactNode;
  /** False where the API cannot sort or filter (exam pages). */
  sortable?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  const items = data?.items ?? [];
  const page = data?.page ?? 1;
  const total = data?.total ?? 0;
  const limit = data?.limit || 40;
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(total, page * limit);
  const filterCount = FILTER_KEYS.filter((k) => k !== "sort" && sp[k]).length;

  return (
    <Container className="py-4">
      <Breadcrumbs crumbs={crumbs} className="mb-3" />
      {hero}
      <div className="flex gap-4">
        <aside className="hidden w-[248px] shrink-0 lg:block" aria-label="Filters">
          <div className="sticky top-[124px] max-h-[calc(100dvh-140px)] overflow-y-auto rounded-sm border border-line bg-surface p-4">{filters}</div>
        </aside>
        <section className="min-w-0 flex-1">
          <div className="rounded-sm border border-line bg-surface px-3 pt-3 sm:px-4">
            {hero ? (
              <h2 className="text-[18px] font-bold leading-tight text-ink sm:text-[20px]">All {title}</h2>
            ) : (
              <h1 className="text-[18px] font-extrabold leading-tight text-ink sm:text-[22px]">{title}</h1>
            )}
            <p className="mt-1 text-[13px] text-ink-3">
              {data === null ? "Could not load products right now." : total ? `Showing ${from.toLocaleString("en-IN")} to ${to.toLocaleString("en-IN")} of ${total.toLocaleString("en-IN")} products` : "No products match."}
            </p>
            {intro ? <div className="mt-2 text-[13px] text-ink-2">{intro}</div> : null}
            {top ? <div className="mt-3">{top}</div> : null}
            {sortable ? (
              <>
                <div className="mt-2 hidden border-t border-line pt-1 lg:block">
                  <SortTabs base={base} sp={sp} search={search} />
                </div>
                <div className="mt-3 lg:hidden">
                  <Suspense fallback={<div className="h-11" />}>
                    <MobileSheets filters={filters} sort={<SortList base={base} sp={sp} search={search} />} sortLabel={sortLabel(sp, search)} filterCount={filterCount} />
                  </Suspense>
                </div>
              </>
            ) : null}
            <ActiveFilters base={base} sp={sp} />
            <div className="h-3" />
          </div>

          <div className="mt-3">
            {items.length > 0 ? (
              <>
                <ProductGrid items={items} />
                <Pagination base={base} sp={sp} page={page} totalPages={data?.totalPages ?? 1} />
                <JsonLd data={itemListLd(items, from - 1)} />
              </>
            ) : (
              <div className="rounded-sm border border-line bg-surface">
                <EmptyState
                  icon={<Icon name="search" size={36} />}
                  title={emptyTitle && data !== null && !hasFilters(sp) ? emptyTitle : data === null ? "Products did not load" : hasFilters(sp) ? "No products match these filters" : "Nothing here yet"}
                  body={emptyBody && data !== null && !hasFilters(sp) ? emptyBody : data === null ? "Please refresh the page in a moment." : hasFilters(sp) ? "Remove a filter or widen the price range." : "Check back soon or search the whole shop."}
                  action={
                    emptyAction ??
                    (hasFilters(sp) ? (
                      <ButtonLink href={base} variant="secondary" rel="nofollow">Clear filters</ButtonLink>
                    ) : (
                      <ButtonLink href="/shop" variant="secondary">Browse all products</ButtonLink>
                    ))
                  }
                />
              </div>
            )}
          </div>
          {bottom ? <div className="mt-6">{bottom}</div> : null}
        </section>
      </div>
    </Container>
  );
}
