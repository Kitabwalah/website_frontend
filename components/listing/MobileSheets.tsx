"use client";
/** Phone results bar (§13.2): sticky material with "Sort" and "Filters (n)"
 *  capsules and the result count. Each opens a bottom sheet holding the same
 *  server-rendered sort list and filter rail as desktop. */
import { useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { Sheet } from "@/components/checkout/Sheet";

export function MobileSheets({ filters, sort, sortLabel, filterCount, countLine }: { filters: ReactNode; sort: ReactNode; sortLabel: string; filterCount: number; countLine?: string }) {
  const [open, setOpen] = useState<null | "filter" | "sort">(null);
  const pathname = usePathname();
  const params = useSearchParams();
  const key = `${pathname}?${params.toString()}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    // A filter link was followed: close the sheet.
    setLastKey(key);
    setOpen(null);
  }

  const capsule = "inline-flex h-9 shrink-0 items-center gap-1.5 circle bg-surface px-3.5 text-[14px] font-semibold text-ink ring-1 ring-inset ring-line transition-transform active:scale-[.97]";

  return (
    <>
      <div className="material-bar sticky top-[var(--kw-header-h,112px)] z-30 -mx-3 mb-3 flex h-14 items-center gap-2 border-b border-[rgba(15,23,42,.06)] px-3 sm:-mx-4 sm:px-4">
        <button type="button" onClick={() => setOpen("sort")} className={capsule} aria-haspopup="dialog">
          <Icon name="sort" size={16} />
          <span className="max-w-[9rem] truncate">{sortLabel}</span>
        </button>
        <button type="button" onClick={() => setOpen("filter")} className={cn(capsule, filterCount > 0 && "bg-brand-tint ring-0")} aria-haspopup="dialog">
          <Icon name="filter" size={16} />
          {filterCount > 0 ? `Filters (${filterCount})` : "Filters"}
        </button>
        {countLine ? <span className="ml-auto truncate pl-2 text-[12px] text-ink-3">{countLine}</span> : null}
      </div>
      <Sheet open={open === "sort"} onClose={() => setOpen(null)} title="Sort by">
        {sort}
      </Sheet>
      <Sheet open={open === "filter"} onClose={() => setOpen(null)} title="Filters" large>
        {filters}
      </Sheet>
    </>
  );
}
