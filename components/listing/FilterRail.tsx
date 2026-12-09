import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductFacets } from "@/lib/catalog";
import { cn, decodeEntities } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { DISCOUNTS, PRICE_BUCKETS, hrefWith, many, one, toggleHref, type SP } from "./query";

export interface SubLink {
  name: string;
  href: string;
  count?: number;
  active?: boolean;
}

/**
 * Flipkart-style filter column. Pure links and one GET form, so it works with
 * no JavaScript and every filtered state has its own URL. Filter links carry
 * rel="nofollow" so crawlers stay on the clean category URLs.
 */
export function FilterRail({
  base,
  sp,
  facets,
  subLinks,
  subTitle = "Categories",
  categoryFacet,
}: {
  base: string;
  sp: SP;
  facets?: ProductFacets | null;
  /** Child categories (real pages) shown at the top. */
  subLinks?: SubLink[];
  subTitle?: string;
  /** Category filter via ?cat= (shop, search, store). */
  categoryFacet?: { slug: string; name: string; count?: number }[];
}) {
  const min = one(sp.min);
  const max = one(sp.max);
  const rating = one(sp.rating);
  const discount = one(sp.discount);
  const condition = one(sp.condition);
  const anyFilter = ["min", "max", "instock", "condition", "rating", "discount", "author", "publisher", "language", "cat"].some((k) => sp[k]);
  const keep = Object.entries(sp).filter(([k, v]) => v !== undefined && !["min", "max", "page"].includes(k));

  return (
    <div className="divide-y divide-line text-[13px]">
      <div className="flex items-center justify-between pb-3">
        <h2 className="text-[17px] font-bold text-ink">Filters</h2>
        {anyFilter ? (
          <Link href={hrefWith(base, sp, { min: null, max: null, instock: null, condition: null, rating: null, discount: null, author: null, publisher: null, language: null, cat: null })} rel="nofollow" className="text-[12px] font-semibold text-ink-2 hover:underline">
            Clear all
          </Link>
        ) : null}
      </div>

      {subLinks && subLinks.length > 0 ? (
        <Group title={subTitle}>
          <div className="flex flex-wrap gap-1.5">
            {subLinks.map((s) => (
              <Chip key={s.href} href={s.href} on={!!s.active} label={decodeEntities(s.name)} count={s.count} follow />
            ))}
          </div>
        </Group>
      ) : null}

      {categoryFacet && categoryFacet.length > 0 ? (
        <Group title="Category">
          <CheckList base={base} sp={sp} param="cat" values={categoryFacet.map((c) => ({ value: c.slug, label: decodeEntities(c.name), count: c.count }))} />
        </Group>
      ) : null}

      <Group title="Price">
        <div className="flex flex-wrap gap-1.5">
          {PRICE_BUCKETS.map((b) => {
            const active = (min ?? "") === String(b.min ?? "") && (max ?? "") === String(b.max ?? "");
            return (
              <Chip
                key={b.label}
                on={active}
                label={b.label}
                href={active ? hrefWith(base, sp, { min: null, max: null }) : hrefWith(base, sp, { min: b.min !== undefined ? String(b.min) : null, max: b.max !== undefined ? String(b.max) : null })}
              />
            );
          })}
        </div>
        <form action={base} method="get" className="mt-3 flex items-center gap-1.5">
          {keep.flatMap(([k, v]) => (Array.isArray(v) ? v : [v as string]).map((x, i) => <input key={`${k}-${i}`} type="hidden" name={k} value={x} />))}
          <label className="sr-only" htmlFor={`min-${base}`}>Minimum price</label>
          <input id={`min-${base}`} name="min" inputMode="numeric" pattern="[0-9]*" defaultValue={min} placeholder={facets?.priceRange.min ? `₹${Math.floor(Number(facets.priceRange.min))}` : "Min"} className="h-8 w-full min-w-0 rounded-sm border border-line-strong bg-surface px-2 text-[13px] outline-none focus:border-ink-2" />
          <span className="text-ink-4">to</span>
          <label className="sr-only" htmlFor={`max-${base}`}>Maximum price</label>
          <input id={`max-${base}`} name="max" inputMode="numeric" pattern="[0-9]*" defaultValue={max} placeholder={facets?.priceRange.max ? `₹${Math.ceil(Number(facets.priceRange.max))}` : "Max"} className="h-8 w-full min-w-0 rounded-sm border border-line-strong bg-surface px-2 text-[13px] outline-none focus:border-ink-2" />
          <button type="submit" className="h-8 shrink-0 rounded-sm border border-line-strong bg-surface px-2.5 text-[12px] font-bold text-ink hover:border-ink-3">Go</button>
        </form>
      </Group>

      {facets && facets.availability.outOfStock > 0 ? (
        <Group title="Availability">
          <Toggle href={hrefWith(base, sp, { instock: one(sp.instock) === "1" ? null : "1" })} on={one(sp.instock) === "1"} label="In stock only" count={facets.availability.inStock} />
        </Group>
      ) : null}

      {facets && facets.condition.new > 0 && facets.condition.used > 0 ? (
        <Group title="Condition">
          <div className="flex flex-wrap gap-1.5">
            {(["new", "used"] as const).map((c) => (
              <Chip key={c} href={hrefWith(base, sp, { condition: condition === c ? null : c })} on={condition === c} label={c === "new" ? "New" : "Used"} count={facets.condition[c]} />
            ))}
          </div>
        </Group>
      ) : null}

      {facets && facets.ratings.some((r) => r.count > 0) ? (
        <Group title="Customer rating">
          <div className="flex flex-wrap gap-1.5">
            {facets.ratings
              .filter((r) => r.count > 0 && r.minRating >= 2)
              .map((r) => (
                <Chip key={r.minRating} href={hrefWith(base, sp, { rating: rating === String(r.minRating) ? null : String(r.minRating) })} on={rating === String(r.minRating)} label={`${r.minRating}★ & up`} count={r.count} />
              ))}
          </div>
        </Group>
      ) : null}

      {!facets || facets.onSale > 0 ? (
        <Group title="Discount">
          <div className="flex flex-wrap gap-1.5">
            {DISCOUNTS.map((d) => (
              <Chip key={d} href={hrefWith(base, sp, { discount: discount === String(d) ? null : String(d) })} on={discount === String(d)} label={`${d}%+ off`} />
            ))}
          </div>
        </Group>
      ) : null}

      {facets && facets.languages.length > 1 ? (
        <Group title="Language">
          <CheckList base={base} sp={sp} param="language" values={facets.languages.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
        </Group>
      ) : null}

      {facets && facets.publishers.length > 0 ? (
        <Group title="Publisher" closed>
          <CheckList base={base} sp={sp} param="publisher" values={facets.publishers.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
        </Group>
      ) : null}

      {facets && facets.authors.length > 0 ? (
        <Group title="Author" closed>
          <CheckList base={base} sp={sp} param="author" values={facets.authors.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
        </Group>
      ) : null}
    </div>
  );
}

function Group({ title, children, closed }: { title: string; children: ReactNode; closed?: boolean }) {
  return (
    <details open={!closed} className="group py-4">
      <summary className="font-display flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevronDown" size={14} className="text-ink-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Box({ on }: { on: boolean }) {
  return (
    <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-xs border", on ? "border-ink-2 bg-ink-2 text-surface" : "border-line-strong bg-surface")} aria-hidden>
      {on ? <Icon name="check" size={12} strokeWidth={3} /> : null}
    </span>
  );
}

function Radio({ on }: { on: boolean }) {
  return (
    <span className={cn("grid h-4 w-4 shrink-0 place-items-center circle border", on ? "border-ink-2" : "border-line-strong")} aria-hidden>
      {on ? <span className="h-2 w-2 circle bg-ink-2" /> : null}
    </span>
  );
}

function Toggle({ href, on, label, count, radio }: { href: string; on: boolean; label: string; count?: number; radio?: boolean }) {
  return (
    <Link href={href} rel="nofollow" aria-pressed={on} className={cn("flex items-center gap-2 rounded-sm px-1.5 py-1 hover:bg-surface-2", on ? "font-bold text-ink" : "text-ink-2")}>
      {radio ? <Radio on={on} /> : <Box on={on} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? <span className="shrink-0 text-[12px] text-ink-4 tabular-nums">{count}</span> : null}
    </Link>
  );
}

function CheckList({ base, sp, param, values }: { base: string; sp: SP; param: string; values: { value: string; label: string; count?: number }[] }) {
  const cur = many(sp[param]);
  const shown = values.slice(0, 12);
  return (
    <ul className="space-y-0.5">
      {shown.map((v) => (
        <li key={v.value}>
          <Toggle href={toggleHref(base, sp, param, v.value)} on={cur.includes(v.value)} label={v.label} count={v.count} />
        </li>
      ))}
    </ul>
  );
}

/** A filter as a tappable chip: dark when on. */
function Chip({ href, on, label, count, follow }: { href: string; on: boolean; label: string; count?: number; follow?: boolean }) {
  return (
    <Link
      href={href}
      rel={follow ? undefined : "nofollow"}
      aria-pressed={on}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[13px] transition-colors",
        on ? "border-ink bg-ink font-semibold text-surface" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3 hover:text-ink",
      )}
    >
      {label}
      {count !== undefined ? <span className={cn("text-[11px] tabular-nums", on ? "text-surface/70" : "text-ink-4")}>{count}</span> : null}
    </Link>
  );
}
