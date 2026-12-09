import { Suspense, type ReactNode } from "react";
import type { ProductCard as P, Paged } from "@/lib/types";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { itemListLd, type Crumb } from "@/lib/seo";
import { ButtonLink, EmptyState, LargeTitle } from "@/components/checkout/kit";
import { FILTER_KEYS, hasFilters, type SP } from "./query";
import { SortList, SortSegmented, sortHrefs, sortLabel } from "./SortTabs";
import { Pagination } from "./Pagination";
import { ProductGrid } from "./ProductGrid";
import { MobileSheets } from "./MobileSheets";
import { ActiveFilters } from "./ActiveFilters";
import { ListingPending, PendingVeil } from "./ListingPending";

const n = (x: number) => x.toLocaleString("en-IN");

/** Shared layout for every product listing (DESIGN_DIRECTION §13.2): large
 *  title + count, optional hero, a white filter rail card on desktop and
 *  bottom sheets on phones, segmented sort, removable filter capsules, the
 *  grid and pagination. Filter links dim the grid while the next page loads. */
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
  emptyArt,
  chips,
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
  emptyArt?: ReactNode;
  /** Quick chips row under the title (search intent chips). */
  chips?: ReactNode;
}) {
  const items = data?.items ?? [];
  const page = data?.page ?? 1;
  const total = data?.total ?? 0;
  const limit = data?.limit || 40;
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(total, page * limit);
  const filterCount = FILTER_KEYS.filter((k) => k !== "sort" && sp[k]).length;
  const countLine = data === null ? "Could not load products right now." : total ? `Showing ${n(from)} to ${n(to)} of ${n(total)}` : "No products match.";

  return (
    <ListingPending>
      <Container className="pb-12 pt-3 lg:pt-4">
        <Breadcrumbs crumbs={crumbs} className="mb-3" />
        {hero ?? (
          <div className="mb-5">
            <LargeTitle title={title} meta={total ? `${n(total)} products` : undefined} />
            {intro ? <div className="mt-2 text-[15px] text-ink-2">{intro}</div> : null}
          </div>
        )}
        {hero && intro ? <div className="mb-4 text-[15px] text-ink-2">{intro}</div> : null}
        {chips ? <div className="mb-4">{chips}</div> : null}

        <div className="flex gap-6">
          <aside className="hidden w-[264px] shrink-0 lg:block" aria-label="Filters">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <div className="no-scrollbar sticky top-[124px] max-h-[calc(100dvh-140px)] overflow-y-auto rounded-lg bg-surface px-5 pb-3 pt-4">{filters}</div>
          </aside>

          <section className="min-w-0 flex-1" aria-label="Products" data-track-section="listing-grid">
            {/* Desktop results header: title + count left, segmented sort right */}
            <div className="mb-3 hidden items-end justify-between gap-4 lg:flex">
              <div className="min-w-0">
                {hero ? <h2 className="truncate text-[21px] font-semibold leading-[26px] text-ink">All {title}</h2> : null}
                <p className="text-[13px] text-ink-3">{countLine}</p>
              </div>
              {sortable ? (
                <div className="w-full max-w-[600px] shrink">
                  <SortSegmented items={sortHrefs(base, sp, search)} />
                </div>
              ) : null}
            </div>

            {/* Phone results bar: sticky material with Sort and Filters capsules */}
            <div className="contents lg:hidden">
              {hero ? <h2 className="mb-1 text-[20px] font-semibold leading-[25px] text-ink">All {title}</h2> : null}
              {sortable ? (
                <Suspense fallback={<div className="h-14" />}>
                  <MobileSheets filters={filters} sort={<SortList base={base} sp={sp} search={search} />} sortLabel={sortLabel(sp, search)} filterCount={filterCount} countLine={countLine} />
                </Suspense>
              ) : (
                <p className="mb-2 text-[13px] text-ink-3">{countLine}</p>
              )}
            </div>

            {top ? <div className="mb-3">{top}</div> : null}
            <ActiveFilters base={base} sp={sp} />

            <div className="relative">
              <PendingVeil />
              {items.length > 0 ? (
                <div className="transition-opacity duration-200 group-data-[pending=true]/listing:opacity-40">
                  <ProductGrid items={items} />
                  <Pagination base={base} sp={sp} page={page} totalPages={data?.totalPages ?? 1} />
                  <JsonLd data={itemListLd(items, from - 1)} />
                </div>
              ) : (
                /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
                <div className="rounded-lg bg-surface">
                  <EmptyState
                    art={emptyArt}
                    icon={<Icon name="search" size={34} />}
                    title={emptyTitle && data !== null && !hasFilters(sp) ? emptyTitle : data === null ? "Products did not load" : hasFilters(sp) ? "No products match these filters" : "Nothing here yet"}
                    body={emptyBody && data !== null && !hasFilters(sp) ? emptyBody : data === null ? "Please refresh the page in a moment." : hasFilters(sp) ? "Remove a filter or widen the price range." : "Check back soon or search the whole shop."}
                    action={
                      emptyAction ??
                      (hasFilters(sp) ? (
                        <ButtonLink href={base} variant="outline" size="lg" rel="nofollow">
                          Clear filters
                        </ButtonLink>
                      ) : (
                        <ButtonLink href="/shop" variant="outline" size="lg">
                          Browse all products
                        </ButtonLink>
                      ))
                    }
                  />
                </div>
              )}
            </div>
            {bottom ? <div className="mt-8">{bottom}</div> : null}
          </section>
        </div>
      </Container>
    </ListingPending>
  );
}
