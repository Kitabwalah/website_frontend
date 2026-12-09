"use client";
/**
 * Search results. Runs in the browser so the search carries the customer's
 * token (search history) and device id, exactly like the app, and gets the
 * backend's searchId back for click analytics (docs/SEARCH_ANALYTICS.md):
 *   GET  /catalog/search?q=&deviceId=&...filters
 *   POST /catalog/search/click {searchId?, productId, position, deviceId}
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { track } from "@/lib/analytics";
import { sellingPrice } from "@/lib/format";
import type { Paged, ProductCard as P } from "@/lib/types";
import { ProductCardSkeleton } from "@/components/product/ProductCard";
import { Container } from "@/components/ui/primitives";
import { ButtonLink, EmptyState, Skeleton } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { ListingShell } from "./ListingShell";
import { FilterRail } from "./FilterRail";
import { PAGE_SIZE, toApiQuery, type SP } from "./query";

interface SearchPayload extends Paged<P> {
  query: string;
  correctedQuery: string | null;
  matchMode: "all_words" | "any_word" | "fuzzy" | "none";
  searchId: number | null;
  historySaved?: boolean;
  categorySlug?: string | null;
  /** Search v2 (optional): the query looks like a used-book hunt. */
  intent?: { usedBooks?: boolean } | null;
}

function recordClick(click: { searchId: number | null; productId: number; position: number }) {
  const deviceId = useAuth.getState().deviceId;
  void api("/catalog/search/click", {
    method: "POST",
    body: { ...(click.searchId ? { searchId: click.searchId } : {}), productId: click.productId, position: click.position, ...(deviceId ? { deviceId } : {}) },
  }).catch(() => {
    /* analytics only */
  });
}

export function SearchResults({ categories }: { categories: { slug: string; name: string }[] }) {
  const params = useSearchParams();
  const sp = useMemo(() => {
    const o: SP = {};
    params.forEach((v, k) => {
      const cur = o[k];
      o[k] = cur === undefined ? v : Array.isArray(cur) ? [...cur, v] : [cur, v];
    });
    return o;
  }, [params]);
  const q = (params.get("q") ?? "").trim().replace(/\s+/g, " ");
  const deviceId = useAuth((s) => s.deviceId);
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const apiQuery = useMemo(() => {
    const { sortBy, order, ...rest } = toApiQuery(sp, { search: true });
    return { ...rest, ...(sortBy ? { sortBy, order } : {}), q, view: "compact", categorySlug: undefined };
  }, [sp, q]);

  const res = useQuery({
    queryKey: ["search", apiQuery, !!token],
    enabled: q.length >= 2 && hydrated,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    queryFn: ({ signal }) => api<SearchPayload>("/catalog/search", { query: { ...apiQuery, deviceId }, signal }),
  });

  const tracked = useRef<string>("");
  useEffect(() => {
    const d = res.data;
    if (!d || res.isPlaceholderData) return;
    const key = `${q}|${d.page}`;
    if (tracked.current === key) return;
    tracked.current = key;
    if (d.page === 1) track("search", { search_term: q });
    track("view_item_list", { item_list_name: "Search results", items: d.items.slice(0, 20).map((p, i) => ({ item_id: p.id, item_name: p.title, index: i, price: sellingPrice(p) })) });
  }, [res.data, res.isPlaceholderData, q]);

  if (q.length < 2) {
    return (
      <Container className="py-6">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="search" size={34} />} title="Search the shop" body="Type at least two letters: a title, author, publisher, ISBN or subject." />
        </div>
      </Container>
    );
  }

  const d = res.data;
  const base = "/search";
  if (!d) {
    return (
      <Container className="pb-12 pt-4">
        <Skeleton className="h-4 w-40 rounded-xs" />
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <Skeleton className="mt-4 h-10 w-72 max-w-full rounded-md" />
        <div className="mt-4 flex gap-2">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9 w-24 circle" />)}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5 lg:gap-4">
          {Array.from({ length: 10 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
        {res.isError ? <p className="mt-4 text-center text-ink-3">Search did not load. Please try again.</p> : null}
      </Container>
    );
  }

  const shownQuery = d.correctedQuery || q;
  const offset = (d.page - 1) * (d.limit || PAGE_SIZE);
  const zero = d.total === 0;

  return (
    <div
      onClickCapture={(e) => {
        const a = (e.target as HTMLElement).closest("a[href^='/product/']");
        if (!a) return;
        const slug = a.getAttribute("href")!.slice("/product/".length);
        const idx = d.items.findIndex((p) => p.slug === slug);
        if (idx < 0) return;
        const p = d.items[idx];
        const position = offset + idx;
        recordClick({ searchId: d.searchId, productId: p.id, position });
        track("select_item", { item_list_name: "Search results", items: [{ item_id: p.id, item_name: p.title, index: position }] });
      }}
    >
      <ListingShell
        base={base}
        sp={sp}
        search
        crumbs={[{ name: `Search: ${q}`, href: `/search?q=${encodeURIComponent(q)}` }]}
        title={<>Results for &ldquo;{shownQuery}&rdquo;</>}
        intro={
          d.correctedQuery && d.correctedQuery.toLowerCase() !== q.toLowerCase() ? (
            <p className="text-[15px] text-ink-2">
              Showing results for <b className="font-semibold text-ink">{d.correctedQuery}</b>.{" "}
              <span className="text-ink-3">You searched for {q}.</span>
            </p>
          ) : d.matchMode === "any_word" || d.matchMode === "fuzzy" ? (
            <p className="text-[15px] text-ink-2">No exact match for every word, so these are the closest results.</p>
          ) : null
        }
        chips={zero ? undefined : <IntentChips q={shownQuery} sp={sp} usedBooks={!!d.intent?.usedBooks} categories={categories} detected={d.categorySlug ?? null} />}
        data={d}
        filters={<FilterRail base={base} sp={sp} categoryFacet={categories} />}
        emptyTitle={`No results for "${q}"`}
        emptyBody="Check the spelling or try fewer words. If we do not stock it yet, request it and we will try to source it."
        emptyArt={
          zero ? (
            <span className="mb-5 grid h-20 w-20 place-items-center circle bg-request-tint text-request" aria-hidden>
              <Icon name="book" size={34} />
            </span>
          ) : undefined
        }
        emptyAction={
          zero ? (
            <>
              <ButtonLink href={`/book-request?title=${encodeURIComponent(q)}`} size="lg">
                Request this book
              </ButtonLink>
              {d.intent?.usedBooks ? (
                <ButtonLink href={`/used-books?q=${encodeURIComponent(q)}`} variant="outline" size="lg">
                  See used books
                </ButtonLink>
              ) : (
                <ButtonLink href="/shop" variant="outline" size="lg">
                  Browse all products
                </ButtonLink>
              )}
            </>
          ) : undefined
        }
      />
    </div>
  );
}

/** Quick chips under the search title: used books (when search v2 flags the
 *  intent), the detected category, in stock, and the top-level categories. */
function IntentChips({ q, sp, usedBooks, categories, detected }: { q: string; sp: SP; usedBooks: boolean; categories: { slug: string; name: string }[]; detected: string | null }) {
  const cur = new Set(Array.isArray(sp.cat) ? sp.cat : sp.cat ? [sp.cat] : []);
  const instock = sp.instock === "1";
  const base = `/search?q=${encodeURIComponent(q)}`;
  const with_ = (extra: string) => `${base}${extra}`;
  const chip = (on: boolean) =>
    `inline-flex h-9 shrink-0 items-center gap-1.5 circle px-3.5 text-[14px] transition-[background-color,transform] duration-150 active:scale-[.97] ${on ? "bg-brand-tint font-semibold text-ink" : "bg-surface font-medium text-ink-2 hover:text-ink"}`;
  const ordered = detected ? [...categories.filter((c) => c.slug === detected), ...categories.filter((c) => c.slug !== detected)] : categories;
  return (
    <nav className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0" aria-label="Refine search">
      {usedBooks ? (
        <Link href={`/used-books?q=${encodeURIComponent(q)}`} className={`${chip(false)} bg-used-tint text-used-deep`}>
          <Icon name="recycle" size={16} />
          See used books
        </Link>
      ) : null}
      <Link rel="nofollow" href={instock ? base : with_("&instock=1")} className={chip(instock)} aria-pressed={instock}>
        {instock ? <Icon name="check" size={16} strokeWidth={2.5} /> : null}
        In stock
      </Link>
      {ordered.slice(0, 12).map((c) => {
        const on = cur.has(c.slug);
        return (
          <Link key={c.slug} rel="nofollow" href={on ? base : with_(`&cat=${encodeURIComponent(c.slug)}`)} className={chip(on)} aria-pressed={on}>
            {on ? <Icon name="check" size={16} strokeWidth={2.5} /> : null}
            {c.name}
          </Link>
        );
      })}
    </nav>
  );
}
