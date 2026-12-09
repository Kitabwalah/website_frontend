import Link from "next/link";
import { cn } from "@/lib/format";
import { SEARCH_SORTS, SORTS, hrefWith, one, type SP } from "./query";

export function SortTabs({ base, sp, search = false }: { base: string; sp: SP; search?: boolean }) {
  const list = search ? SEARCH_SORTS : SORTS;
  const cur = list.find((s) => s.key === one(sp.sort))?.key ?? list[0].key;
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[13px]">
      <span className="mr-2 font-bold text-ink">Sort by</span>
      {list.map((s, i) => (
        <Link
          key={s.key}
          rel="nofollow"
          href={hrefWith(base, sp, { sort: i === 0 ? null : s.key })}
          aria-current={cur === s.key ? "true" : undefined}
          className={cn("border-b-2 px-2 py-1.5", cur === s.key ? "border-ink font-bold text-ink" : "border-transparent text-ink-2 hover:text-ink")}
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
}

export function sortLabel(sp: SP, search = false): string {
  const list = search ? SEARCH_SORTS : SORTS;
  return (list.find((s) => s.key === one(sp.sort)) ?? list[0]).label;
}

export function SortList({ base, sp, search = false }: { base: string; sp: SP; search?: boolean }) {
  const list = search ? SEARCH_SORTS : SORTS;
  const cur = list.find((s) => s.key === one(sp.sort))?.key ?? list[0].key;
  return (
    <ul className="divide-y divide-line">
      {list.map((s, i) => (
        <li key={s.key}>
          <Link rel="nofollow" href={hrefWith(base, sp, { sort: i === 0 ? null : s.key })} className={cn("flex h-12 items-center justify-between text-[14px]", cur === s.key ? "font-bold text-ink" : "text-ink-2")}>
            {s.label}
            <span className={cn("grid h-4 w-4 place-items-center rounded-full border", cur === s.key ? "border-ink-2" : "border-line-strong")} aria-hidden>
              {cur === s.key ? <span className="h-2 w-2 rounded-full bg-ink-2" /> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
