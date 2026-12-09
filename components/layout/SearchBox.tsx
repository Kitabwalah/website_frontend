"use client";
/** Header search. OWNED BY the browse workstream: add live suggestions
 *  (Typesense via /catalog/search), recent searches and keyboard nav here. */
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon } from "@/components/ui/Icon";

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const t = q.trim();
        if (t) router.push(`/search?q=${encodeURIComponent(t)}`);
      }}
      className="relative"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        name="q"
        placeholder="Search books, authors, ISBN, stationery"
        aria-label="Search"
        className="h-11 w-full rounded-md border border-ink/15 bg-surface pl-11 pr-4 text-[14px] text-ink placeholder:text-ink-4 outline-none focus:border-ink-2"
        autoComplete="off"
        enterKeyHint="search"
      />
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
    </form>
  );
}

export function SearchBox() {
  return (
    <Suspense fallback={<div className="h-11 w-full rounded-md bg-surface" />}>
      <Inner />
    </Suspense>
  );
}
