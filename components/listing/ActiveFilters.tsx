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
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {chips.map((ch) => (
        <li key={ch.href + ch.label}>
          <Link href={ch.href} rel="nofollow" className="inline-flex h-7 items-center gap-1 rounded-sm border border-line-strong bg-surface-2 pl-2 pr-1.5 text-[12px] font-semibold text-ink-2 hover:border-ink-3">
            {ch.label}
            <Icon name="close" size={12} />
            <span className="sr-only">Remove filter</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
