"use client";
import { asset } from "@/lib/assets";
/**
 * The Used Books tab: search, category pills, condition and price filters,
 * sort, and a grid of buyable books (GET /usedbooks/books). The first page is
 * server-rendered and passed in so the page is crawlable.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { usedApi, type UsedFilters } from "../api";
import { Empty, ErrorNote, Segmented } from "../ui";
import { capsule, e1, primaryCta, r12, r16, r20 } from "../shape";
import m from "../motion.module.css";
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

  const condition = conditions[0] ?? null;
  const gridKey = `${condition ?? "all"}-${cat ?? "all"}-${maxPrice ?? 0}-${sort}-${q}`;
  return (
    <div className={m.vars}>
      <div className={cn(r16, e1, "relative -mt-7 bg-surface md:-mt-8")}>
        <label htmlFor="used-q" className="sr-only">
          Search used books
        </label>
        <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
        <input
          id="used-q"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search used books by title or author"
          className={cn(r16, "h-14 w-full bg-surface pl-12 pr-12 text-[16px] text-ink outline-none placeholder:text-ink-4 focus:ring-2 focus:ring-brand-focus [&::-webkit-search-cancel-button]:hidden")}
        />
        {text ? (
          <button type="button" onClick={() => setText("")} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center circle text-ink-3 hover:bg-surface-3">
            <span className="circle grid h-4 w-4 place-items-center bg-ink-4 text-surface">
              <Icon name="close" size={10} strokeWidth={3} />
            </span>
          </button>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <div className="min-w-[440px] max-w-[560px]">
            <Segmented<"all" | BookCondition>
              name="condition"
              value={condition ?? "all"}
              onChange={(v) => setConditions(v === "all" ? [] : [v])}
              options={[{ value: "all", label: "All" }, ...CONDITIONS.map((c) => ({ value: c, label: CONDITION_LABELS[c] }))]}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRICE_CAPS.map((p) => {
            const on = maxPrice === p;
            return (
              <button key={p} type="button" aria-pressed={on} onClick={() => setMaxPrice(on ? undefined : p)} className={cn(capsule, "inline-flex h-9 items-center gap-1 px-3.5 text-[14px] transition-colors duration-150", on ? "bg-brand-tint font-semibold text-ink" : "bg-surface font-medium text-ink-2 hover:bg-surface-3")}>
                <span className={cn("grid overflow-hidden transition-[width] duration-200", on ? "w-4" : "w-0")} aria-hidden>
                  <Icon name="check" size={16} strokeWidth={2.25} />
                </span>
                Under ₹{p}
              </button>
            );
          })}
          <label className={cn(capsule, "relative inline-flex h-9 items-center gap-1.5 bg-surface pl-3.5 pr-8 text-[14px] font-medium text-ink-2")}>
            <Icon name="sort" size={16} />
            <span className="sr-only">Sort</span>
            <select id="used-sort" value={sort} onChange={(e) => setSort(e.target.value as UsedSort)} className="appearance-none bg-transparent font-semibold text-ink outline-none">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-3 text-ink-3" />
          </label>
        </div>
      </div>
      {condition ? <p className={cn("mt-2 text-[13px] text-ink-3", m.fadeIn)} key={condition}>{CONDITION_LABELS[condition]}: {CONDITION_HINTS[condition].toLowerCase()}.</p> : null}

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Category">
        {[{ slug: undefined as string | undefined, name: "All categories" }, ...categories.map((c) => ({ slug: c.slug as string | undefined, name: c.name }))].map((c) => {
          const on = cat === c.slug;
          return (
            <button key={c.slug ?? "all"} type="button" aria-pressed={on} onClick={() => setCat(c.slug)} className={cn(capsule, "h-9 shrink-0 whitespace-nowrap px-4 text-[14px] transition-colors duration-150", on ? "bg-ink font-semibold text-surface" : "bg-surface font-medium text-ink-2 hover:bg-surface-3")}>
              {c.name}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-[14px] font-semibold text-ink-2" aria-live="polite">
        {refetching ? "Loading" : total > 0 ? `${total} used ${total === 1 ? "book" : "books"}` : ""}
      </p>

      {query.isError && !acc.length ? (
        <div className="mt-3">
          <ErrorNote text={errorMessage(query.error, "Used books are unavailable right now.")} onRetry={() => query.refetch()} />
        </div>
      ) : !query.isFetching && acc.length === 0 ? (
        <div className={cn(r20, "mt-3 bg-surface")}>
          <Empty
            art={<Image src={asset("/illustrations/print/books-box.webp")} alt="" width={735} height={671} className="h-auto w-[160px]" />}
            title="No used books match"
            body="Try fewer filters, or request the book and we will look for it."
            action={<Link href="/book-request" className={primaryCta("h-11 px-5 text-[16px] shadow-none")}>Request a book</Link>}
          />
        </div>
      ) : (
        <div key={gridKey} className={cn("mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6", refetching && "opacity-60 transition-opacity")}>
          {acc.map((b, i) => (
            <div key={b.id} className={m.rise} style={{ ["--i" as string]: Math.min(i, 12) } as CSSProperties}>
              <UsedBookCard b={b} priority={i < 4} />
            </div>
          ))}
        </div>
      )}

      {hasMore ? (
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage} className={cn(r12, "h-12 min-w-[220px] border border-line bg-surface px-6 text-[16px] font-semibold text-ink transition-[background-color,transform] hover:bg-surface-2 active:scale-[.97] disabled:opacity-60")}>
            {query.isFetchingNextPage ? "Loading" : "Show more used books"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
