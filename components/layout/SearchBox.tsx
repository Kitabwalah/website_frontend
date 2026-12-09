"use client";
/**
 * Header search with live suggestions, the app's flow:
 *  - typing (2+ chars, debounced): GET /catalog/search/suggestions?q= plus a
 *    product preview GET /catalog/search?preview=true (no token, not logged)
 *  - empty + signed in: recent searches GET /users/search-history
 *  - full keyboard support (arrows, Enter, Escape) as an ARIA combobox.
 */
import Image from "next/image";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, decodeEntities, productImage, rupees, sellingPrice } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";

interface Suggestion {
  text: string;
  type: "product" | "author" | string;
  productId?: number;
  slug?: string;
}

type Option =
  | { kind: "recent"; text: string }
  | { kind: "suggest"; s: Suggestion }
  | { kind: "product"; p: ProductCard; position: number }
  | { kind: "all"; text: string };

function useDebounced<T>(v: T, ms: number): T {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function historyQueries(r: unknown): string[] {
  const list = Array.isArray(r) ? r : ((r as { history?: unknown[]; items?: unknown[]; searches?: unknown[] })?.history ?? (r as { items?: unknown[] })?.items ?? (r as { searches?: unknown[] })?.searches ?? []);
  return (list as unknown[])
    .map((x) => (typeof x === "string" ? x : ((x as { query?: string; term?: string })?.query ?? (x as { term?: string })?.term ?? "")))
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, 5);
}

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const urlQ = pathname === "/search" ? (params.get("q") ?? "") : "";
  const [q, setQ] = useState(urlQ);
  const [lastUrlQ, setLastUrlQ] = useState(urlQ);
  if (urlQ !== lastUrlQ) {
    setLastUrlQ(urlQ);
    setQ(urlQ);
  }
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  const wrapRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const term = useDebounced(q.trim(), 200);
  const typing = term.length >= 2;

  const suggest = useQuery({
    queryKey: ["suggest", term],
    enabled: open && typing,
    staleTime: 60_000,
    queryFn: ({ signal }) => api<{ suggestions?: Suggestion[] }>("/catalog/search/suggestions", { query: { q: term }, signal, token: null }),
  });
  const preview = useQuery({
    queryKey: ["search-preview", term],
    enabled: open && typing,
    staleTime: 60_000,
    queryFn: ({ signal }) => api<{ items: ProductCard[] }>("/catalog/search", { query: { q: term, preview: true, view: "compact", limit: 4 }, signal, token: null }),
  });
  const history = useQuery({
    queryKey: ["search-history", token],
    enabled: open && !!token && !typing,
    staleTime: 30_000,
    queryFn: async () => historyQueries(await api<unknown>("/users/search-history")),
  });

  const options: Option[] = useMemo(() => {
    if (!typing) return (history.data ?? []).map((text) => ({ kind: "recent" as const, text }));
    const out: Option[] = [];
    const seen = new Set<string>();
    for (const s of (suggest.data?.suggestions ?? []).filter((x) => x?.text?.trim())) {
      const key = s.text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: "suggest", s });
      if (out.length >= 6) break;
    }
    (preview.data?.items ?? []).forEach((p, i) => out.push({ kind: "product", p, position: i }));
    out.push({ kind: "all", text: term });
    return out;
  }, [typing, history.data, suggest.data, preview.data, term]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const go = (text: string) => {
    const t = text.trim();
    if (t.length < 2) return;
    setOpen(false);
    setActive(-1);
    setQ(t);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(t)}`);
    if (token) qc.invalidateQueries({ queryKey: ["search-history"] });
  };

  const pick = (o: Option) => {
    if (o.kind === "recent") return go(o.text);
    if (o.kind === "all") return go(o.text);
    if (o.kind === "suggest") {
      if (o.s.type === "product" && o.s.slug) {
        setOpen(false);
        router.push(`/product/${o.s.slug}`);
        return;
      }
      return go(o.s.text);
    }
    setOpen(false);
    router.push(`/product/${o.p.slug}`);
  };

  const clearHistory = async () => {
    try {
      await api("/users/search-history", { method: "DELETE" });
    } catch {
      /* ignore */
    }
    qc.setQueryData(["search-history", token], []);
  };

  const showPanel = open && (typing || options.length > 0);
  const firstProduct = options.findIndex((o) => o.kind === "product");

  return (
    <form
      ref={wrapRef}
      role="search"
      action="/search"
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && options[active]) pick(options[active]);
        else go(q);
      }}
      className="relative"
    >
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(options.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(-1, a - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
            setActive(-1);
          }
        }}
        type="search"
        name="q"
        placeholder="Search books, authors, ISBN, stationery"
        aria-label="Search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        // slop-ok[rounded]: brief v3 §10.1 search field r-md, surface-3 fill, brand focus ring
        className="h-11 w-full rounded-md border-2 border-transparent bg-surface-3 pl-11 pr-10 text-[15px] text-ink placeholder:text-ink-3 outline-none transition-[background-color,border-color] duration-150 focus:border-brand-focus focus:bg-surface [&::-webkit-search-cancel-button]:hidden"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={255}
      />
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      {q ? (
        <button type="button" aria-label="Clear search" onClick={() => { setQ(""); setActive(-1); inputRef.current?.focus(); }} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center circle text-ink-4 hover:text-ink-2">
          <Icon name="close" size={16} />
        </button>
      ) : null}

      {showPanel ? (
        // slop-ok[rounded,shadow]: brief v3 §10.1 suggestions popover, r-lg with e2
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-[70] max-h-[70dvh] overflow-y-auto rounded-lg bg-surface p-1.5 text-ink shadow-[var(--shadow-e2)]">
          {!typing && options.length ? (
            <div className="flex items-center justify-between px-3 pb-1 pt-0.5 text-[12px] font-bold text-ink-3">
              Recent searches
              <button type="button" onClick={clearHistory} className="font-semibold text-ink-2 hover:underline">Clear</button>
            </div>
          ) : null}
          <ul id={listId} role="listbox" aria-label="Search suggestions">
            {options.map((o, i) => {
              const id = `${listId}-${i}`;
              const cls = cn("flex w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left text-[15px]", i === active ? "bg-surface-3" : "hover:bg-surface-3");
              if (o.kind === "product") {
                const src = productImage(o.p, "thumbnail");
                return (
                  <li key={id} id={id} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} className={cn(cls, "py-1.5", i === firstProduct && "mt-1 border-t border-line-soft pt-2.5")}>
                    <span className="relative h-11 w-9 shrink-0 overflow-hidden rounded-xs bg-surface-2">
                      {src ? <Image src={src} alt="" fill sizes="36px" className="object-contain" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 font-semibold text-ink">{decodeEntities(o.p.title)}</span>
                      <span className="text-[12px] font-bold text-ink-2">{rupees(sellingPrice(o.p))}</span>
                    </span>
                  </li>
                );
              }
              const text = o.kind === "suggest" ? o.s.text : o.text;
              return (
                <li key={id} id={id} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} className={cn(cls, "py-2", o.kind === "all" && "mt-1 border-t border-line-soft font-semibold text-ink-2")}>
                  <Icon name={o.kind === "recent" ? "clock" : o.kind === "suggest" && o.s.type === "author" ? "user" : "search"} size={16} className="shrink-0 text-ink-4" />
                  <span className="line-clamp-1 min-w-0 flex-1 text-ink">
                    {o.kind === "all" ? (
                      <>See all results for <b>&ldquo;{o.text}&rdquo;</b></>
                    ) : (
                      decodeEntities(text)
                    )}
                  </span>
                  {o.kind === "suggest" && o.s.type === "author" ? <span className="text-[11px] text-ink-4">Author</span> : null}
                </li>
              );
            })}
          </ul>
          {typing && (suggest.isLoading || preview.isLoading) && options.length <= 1 ? <p className="px-3 py-2 text-[13px] text-ink-3">Searching…</p> : null}
        </div>
      ) : null}
    </form>
  );
}

export function SearchBox() {
  return (
    // slop-ok[rounded]: brief v3 §10.1 search field placeholder, r-md
    <Suspense fallback={<div className="h-11 w-full rounded-md bg-surface-3" />}>
      <Inner />
    </Suspense>
  );
}
