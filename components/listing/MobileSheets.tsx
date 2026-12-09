"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";

/** Mobile "Sort" and "Filter" bar that opens bottom sheets. The sheet content
 *  is the same server-rendered filter rail and sort list as on desktop. */
export function MobileSheets({ filters, sort, sortLabel, filterCount }: { filters: ReactNode; sort: ReactNode; sortLabel: string; filterCount: number }) {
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <div className="-mx-3 grid grid-cols-2 border-y border-line bg-surface text-[13px] font-bold text-ink lg:hidden">
        <button type="button" onClick={() => setOpen("sort")} className="flex h-11 items-center justify-center gap-1.5 border-r border-line">
          <Icon name="sort" size={16} />
          <span className="truncate">Sort: <span className="font-semibold text-ink-2">{sortLabel}</span></span>
        </button>
        <button type="button" onClick={() => setOpen("filter")} className="flex h-11 items-center justify-center gap-1.5">
          <Icon name="filter" size={16} />
          Filter{filterCount > 0 ? <span className="rounded-full bg-ink px-1.5 text-[11px] leading-[18px] text-surface">{filterCount}</span> : null}
        </button>
      </div>
      {open ? (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={open === "sort" ? "Sort products" : "Filter products"}>
          <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(null)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-lg bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-[15px] font-extrabold">{open === "sort" ? "Sort by" : "Filter"}</h2>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-md hover:bg-surface-2">
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="overflow-y-auto px-4 pb-6 pt-2">{open === "sort" ? sort : filters}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
