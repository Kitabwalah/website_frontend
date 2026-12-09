"use client";
/** Marks the listing as pending while a filter, sort or page link on the same
 *  route loads, so the grid dims and a skeleton veil shows (§10.16: after
 *  150ms, never for instant loads). Clears when the URL changes. */
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export function ListingPending({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const key = `${pathname}?${params.toString()}`;
  const [pending, setPending] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setPending(null);
    setShown(false);
  }

  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => setShown(true), 150);
    const giveUp = window.setTimeout(() => setPending(null), 12000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(giveUp);
    };
  }, [pending]);

  return (
    <div
      className="group/listing"
      data-pending={shown ? "true" : undefined}
      aria-busy={shown || undefined}
      onClickCapture={(e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const a = (e.target as HTMLElement).closest("a");
        const href = a?.getAttribute("href");
        if (!a || !href || a.target === "_blank") return;
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin || url.pathname.startsWith("/product/")) return;
        const next = `${url.pathname}?${url.searchParams.toString()}`;
        if (next !== key) setPending(next);
      }}
    >
      {children}
    </div>
  );
}

/** Skeleton veil over the grid while pending. */
export function PendingVeil() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] hidden group-data-[pending=true]/listing:block" aria-hidden>
      {/* slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover) */}
      <div className="mx-auto mt-24 flex w-fit items-center gap-2 circle bg-surface px-4 py-2 text-[13px] font-semibold text-ink-2 shadow-[var(--shadow-e2)]">
        <span className="inline-block h-4 w-4 animate-spin circle border-2 border-ink-3 border-r-transparent" />
        Updating results
      </div>
    </div>
  );
}
