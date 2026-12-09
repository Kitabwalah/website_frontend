import Link from "next/link";
import { cn } from "@/lib/format";
import { RadioMark } from "@/components/checkout/kit";
import { SEARCH_SORTS, SORTS, hrefWith, one, type SP } from "./query";

export { SortSegmented } from "./SortSegmented";

export interface SortItem {
  key: string;
  label: string;
  short: string;
  href: string;
  on: boolean;
}

const SHORT: Record<string, string> = {
  relevance: "Relevance",
  popularity: "Popular",
  price_asc: "Price low",
  price_desc: "Price high",
  newest: "Newest",
  rating: "Rating",
  discount: "Discount",
};

/** Every sort option with its URL, for the segmented control and the sheet. */
export function sortHrefs(base: string, sp: SP, search = false): SortItem[] {
  const list = search ? SEARCH_SORTS : SORTS;
  const cur = list.find((s) => s.key === one(sp.sort))?.key ?? list[0].key;
  return list.map((s, i) => ({ key: s.key, label: s.label, short: SHORT[s.key] ?? s.label, href: hrefWith(base, sp, { sort: i === 0 ? null : s.key }), on: cur === s.key }));
}

export function sortLabel(sp: SP, search = false): string {
  const list = search ? SEARCH_SORTS : SORTS;
  return (list.find((s) => s.key === one(sp.sort)) ?? list[0]).label;
}

/** Sort as an iOS radio list, for the phone sort sheet. */
export function SortList({ base, sp, search = false }: { base: string; sp: SP; search?: boolean }) {
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <ul className="overflow-hidden rounded-lg bg-surface-2">
      {sortHrefs(base, sp, search).map((s) => (
        <li key={s.key} className="relative [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-4 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line">
          <Link rel="nofollow" href={s.href} aria-current={s.on ? "true" : undefined} className={cn("flex h-[52px] items-center justify-between gap-3 px-4 text-[16px] active:bg-surface-3", s.on ? "font-semibold text-ink" : "text-ink")}>
            {s.label}
            <RadioMark on={s.on} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
