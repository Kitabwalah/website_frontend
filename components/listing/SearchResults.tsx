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
import { ButtonLink } from "@/components/ui/Button";
import { Container, EmptyState } from "@/components/ui/primitives";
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
        <div className="rounded-sm border border-line bg-surface">
          <EmptyState icon={<Icon name="search" size={36} />} title="Search the shop" body="Type at least two letters: a title, author, publisher, ISBN or subject." />
        </div>
      </Container>
    );
  }

  const d = res.data;
  const base = "/search";
  if (!d) {
    return (
      <Container className="py-4">
        <div className="skeleton mb-3 h-4 w-48" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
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
            <p>
              Showing results for <b>{d.correctedQuery}</b>. You searched for <span className="italic">{q}</span>.
            </p>
          ) : d.matchMode === "any_word" || d.matchMode === "fuzzy" ? (
            <p>No exact match for every word, so these are the closest results.</p>
          ) : null
        }
        data={d}
        filters={<FilterRail base={base} sp={sp} categoryFacet={categories} />}
        emptyTitle={`No results for "${q}"`}
        emptyBody="Check the spelling or try fewer words. If we do not stock it yet, request it and we will try to source it."
        emptyAction={
          zero ? (
            <div className="flex flex-col items-center gap-2">
              <ButtonLink href={`/book-request?title=${encodeURIComponent(q)}`}>Request this book</ButtonLink>
              <Link href="/shop" className="text-[13px] font-semibold text-ink-2 underline">Browse all products</Link>
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
