"use client";
/**
 * The Used Books tab: search, category pills, condition and price filters,
 * sort, and a grid of buyable books (GET /usedbooks/books). The first page is
 * server-rendered and passed in so the page is crawlable.
 */
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/primitives";
import { usedApi, type UsedFilters } from "../api";
import { ErrorNote } from "../ui";
import { CONDITION_HINTS, CONDITION_LABELS, type BookCondition, type UsedBookCard as Card, type UsedCategory, type UsedPage, type UsedSort } from "../types";
import { UsedBookCard } from "./UsedBookCard";

const CONDITIONS: BookCondition[] = ["like_new", "good", "acceptable", "poor"];
const SORTS: { value: UsedSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];
const PRICE_CAPS = [199, 499, 999];
const LIMIT = 24;

export function UsedBooksBrowser({ categories, initial }: { categories: UsedCategory[]; initial: UsedPage<Card> | null }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | undefined>();
  const [conditions, setConditions] = useState<BookCondition[]>([]);
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [sort, setSort] = useState<UsedSort>("newest");

  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim().length >= 2 ? text.trim() : ""), 400);
    return () => clearTimeout(t);
  }, [text]);

  const filters: UsedFilters = useMemo(() => ({ q: q || undefined, categorySlug: cat, conditions, maxPrice, sort: q && sort === "newest" ? "relevance" : sort }), [q, cat, conditions, maxPrice, sort]);
  const isDefault = !q && !cat && !conditions.length && !maxPrice && sort === "newest";
  const filterKey = JSON.stringify(filters);

  const query = useInfiniteQuery({
    queryKey: ["used-books", filterKey],
    queryFn: ({ pageParam }) => usedApi.list(filters, pageParam, LIMIT),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    initialData: isDefault && initial ? { pages: [initial], pageParams: [1] } : undefined,
    placeholderData: keepPreviousData,
  });
  const acc: Card[] = useMemo(() => {
    const seen = new Set<number>();
    return (query.data?.pages ?? []).flatMap((p) => p.items).filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true)));
  }, [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;
  const hasMore = !!query.hasNextPage;
  const refetching = query.isFetching && !query.isFetchingNextPage;
  const toggleCondition = (c: BookCondition) => setConditions((cur) => CONDITIONS.filter((x) => (x === c ? !cur.includes(c) : cur.includes(x))));

  return (
    <div>
      <div className="relative">
        <label htmlFor="used-q" className="sr-only">
          Search used books
        </label>
        <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          id="used-q"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search used books by title or author"
          className="h-12 w-full rounded-md border border-line-strong bg-surface pl-10 pr-3 text-[15px] text-ink placeholder:text-ink-4 outline-none focus:border-ink-2"
        />
      </div>

      <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Category">
        {[{ slug: undefined as string | undefined, name: "All" }, ...categories.map((c) => ({ slug: c.slug as string | undefined, name: c.name }))].map((c) => {
          const on = cat === c.slug;
          return (
            <button
              key={c.slug ?? "all"}
              type="button"
              aria-pressed={on}
              onClick={() => setCat(c.slug)}
              className={cn("h-9 shrink-0 whitespace-nowrap rounded-md border px-3 text-[13px] font-semibold transition-colors", on ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3")}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {CONDITIONS.map((c) => {
          const on = conditions.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              title={CONDITION_HINTS[c]}
              onClick={() => toggleCondition(c)}
              className={cn("h-8 rounded-md border px-2.5 text-[12px] font-semibold", on ? "border-ink bg-yellow-ground text-ink" : "border-line bg-surface text-ink-3 hover:border-line-strong")}
            >
              {CONDITION_LABELS[c]}
            </button>
          );
        })}
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />
        {PRICE_CAPS.map((p) => {
          const on = maxPrice === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              onClick={() => setMaxPrice(on ? undefined : p)}
              className={cn("h-8 rounded-md border px-2.5 text-[12px] font-semibold", on ? "border-ink bg-yellow-ground text-ink" : "border-line bg-surface text-ink-3 hover:border-line-strong")}
            >
              Under ₹{p}
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor="used-sort" className="text-[12px] text-ink-3">
            Sort
          </label>
          <select id="used-sort" value={sort} onChange={(e) => setSort(e.target.value as UsedSort)} className="h-8 rounded-md border border-line-strong bg-surface px-2 text-[13px] text-ink outline-none">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-[13px] text-ink-3" aria-live="polite">
        {refetching ? "Loading..." : total > 0 ? `${total} used ${total === 1 ? "book" : "books"}` : ""}
      </p>

      {query.isError && !acc.length ? (
        <div className="mt-3">
          <ErrorNote text={errorMessage(query.error, "Used books are unavailable right now.")} onRetry={() => query.refetch()} />
        </div>
      ) : !query.isFetching && acc.length === 0 ? (
        <div className="mt-3 rounded-lg border border-line bg-surface">
          <EmptyState icon={<Icon name="book" size={40} />} title="No used books match" body="Try fewer filters, or request the book and we will look for it." />
        </div>
      ) : (
        <div className={cn("mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6", refetching && "opacity-60")}>
          {acc.map((b, i) => (
            <UsedBookCard key={b.id} b={b} priority={i < 4} />
          ))}
        </div>
      )}

      {hasMore ? (
        <div className="mt-5 flex justify-center">
          <Button variant="secondary" onClick={() => query.fetchNextPage()} loading={query.isFetchingNextPage}>
            Show more used books
          </Button>
        </div>
      ) : null}
    </div>
  );
}
