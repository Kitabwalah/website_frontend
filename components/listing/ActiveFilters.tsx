import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { hrefWith, many, one, toggleHref, type SP } from "./query";

/** Removable chips for every applied filter. */
export function ActiveFilters({ base, sp }: { base: string; sp: SP }) {
  const chips: { label: string; href: string }[] = [];
  const min = one(sp.min);
  const max = one(sp.max);
  if (min || max) chips.push({ label: min && max ? `₹${min} to ₹${max}` : min ? `Over ₹${min}` : `Under ₹${max}`, href: hrefWith(base, sp, { min: null, max: null }) });
  if (one(sp.instock) === "1") chips.push({ label: "In stock", href: hrefWith(base, sp, { instock: null }) });
  const c = one(sp.condition);
  if (c) chips.push({ label: c === "used" ? "Used" : "New", href: hrefWith(base, sp, { condition: null }) });
  const r = one(sp.rating);
  if (r) chips.push({ label: `${r}★ and above`, href: hrefWith(base, sp, { rating: null }) });
  const d = one(sp.discount);
  if (d) chips.push({ label: `${d}% off or more`, href: hrefWith(base, sp, { discount: null }) });
  for (const k of ["language", "publisher", "author", "cat"] as const) {
    for (const v of many(sp[k])) chips.push({ label: k === "cat" ? v.replace(/-/g, " ") : v, href: toggleHref(base, sp, k, v) });
  }
  if (!chips.length) return null;
  if (chips.length > 1) chips.push({ label: "Clear all", href: hrefWith(base, sp, { min: null, max: null, instock: null, condition: null, rating: null, discount: null, author: null, publisher: null, language: null, cat: null }) });
  return (
    <ul className="no-scrollbar -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Applied filters">
      {chips.map((ch) => (
        <li key={ch.href + ch.label} className="shrink-0">
          {ch.label === "Clear all" ? (
            <Link href={ch.href} rel="nofollow" className="inline-flex h-9 items-center px-2 text-[14px] font-semibold text-link hover:underline">
              Clear all
            </Link>
          ) : (
          <Link href={ch.href} rel="nofollow" className="inline-flex h-9 shrink-0 items-center gap-1.5 circle bg-brand-tint pl-3.5 pr-2.5 text-[14px] font-semibold text-ink transition-transform duration-150 active:scale-95">
            {ch.label}
            <span className="grid h-5 w-5 place-items-center circle bg-ink/10">
              <Icon name="close" size={12} strokeWidth={2.5} />
            </span>
            <span className="sr-only">Remove filter</span>
          </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
