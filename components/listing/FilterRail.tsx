import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductFacets } from "@/lib/catalog";
import { cn, decodeEntities } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { kitStyles as s } from "@/components/checkout/kit";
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
    <div className="text-[14px]">
      <div className="flex items-center justify-between border-b border-line-soft pb-3">
        <h2 className="text-[20px] font-semibold leading-[25px] text-ink">Filters</h2>
        {anyFilter ? (
          <Link href={hrefWith(base, sp, { min: null, max: null, instock: null, condition: null, rating: null, discount: null, author: null, publisher: null, language: null, cat: null })} rel="nofollow" className="text-[15px] font-semibold text-link hover:underline">
            Clear all
          </Link>
        ) : null}
      </div>

      {subLinks && subLinks.length > 0 ? (
        <Group title={subTitle}>
          <div className="flex flex-wrap gap-2">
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
        <div className="flex flex-wrap gap-2">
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
        <form action={base} method="get" className="mt-3 flex items-center gap-2">
          {keep.flatMap(([k, v]) => (Array.isArray(v) ? v : [v as string]).map((x, i) => <input key={`${k}-${i}`} type="hidden" name={k} value={x} />))}
          <label className="sr-only" htmlFor={`min-${base}`}>Minimum price</label>
          <input id={`min-${base}`} name="min" inputMode="numeric" pattern="[0-9]*" defaultValue={min} placeholder={facets?.priceRange.min ? `₹${Math.floor(Number(facets.priceRange.min))}` : "Min"} className="h-10 w-full min-w-0 rounded-sm border-0 bg-surface-3 px-3 text-[15px] tabular-nums outline-none placeholder:text-ink-3 focus:bg-surface focus:ring-2 focus:ring-brand-focus" />
          <span className="text-[13px] text-ink-3">to</span>
          <label className="sr-only" htmlFor={`max-${base}`}>Maximum price</label>
          <input id={`max-${base}`} name="max" inputMode="numeric" pattern="[0-9]*" defaultValue={max} placeholder={facets?.priceRange.max ? `₹${Math.ceil(Number(facets.priceRange.max))}` : "Max"} className="h-10 w-full min-w-0 rounded-sm border-0 bg-surface-3 px-3 text-[15px] tabular-nums outline-none placeholder:text-ink-3 focus:bg-surface focus:ring-2 focus:ring-brand-focus" />
          <button type="submit" className="h-10 shrink-0 rounded-sm bg-ink px-3.5 text-[14px] font-semibold text-surface transition-transform active:scale-[.97]">Go</button>
        </form>
      </Group>

      {facets && facets.availability.outOfStock > 0 ? (
        <Group title="Availability">
          <Toggle href={hrefWith(base, sp, { instock: one(sp.instock) === "1" ? null : "1" })} on={one(sp.instock) === "1"} label="In stock only" count={facets.availability.inStock} />
        </Group>
      ) : null}

      {facets && facets.condition.new > 0 && facets.condition.used > 0 ? (
        <Group title="Condition">
          <div className="flex flex-wrap gap-2">
            {(["new", "used"] as const).map((c) => (
              <Chip key={c} href={hrefWith(base, sp, { condition: condition === c ? null : c })} on={condition === c} label={c === "new" ? "New" : "Used"} count={facets.condition[c]} />
            ))}
          </div>
        </Group>
      ) : null}

      {facets && facets.ratings.some((r) => r.count > 0) ? (
        <Group title="Customer rating">
          <div className="flex flex-wrap gap-2">
            {facets.ratings
              .filter((r) => r.count > 0 && r.minRating >= 2)
              .map((r) => (
                <Chip key={r.minRating} href={hrefWith(base, sp, { rating: rating === String(r.minRating) ? null : String(r.minRating) })} on={rating === String(r.minRating)} label={`${r.minRating}★ and up`} count={r.count} />
              ))}
          </div>
        </Group>
      ) : null}

      {!facets || facets.onSale > 0 ? (
        <Group title="Discount">
          <div className="flex flex-wrap gap-2">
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
    <details open={!closed} className="group/f border-b border-line-soft py-3.5 last:border-0">
      <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between font-display text-[16px] font-semibold tracking-[-0.01em] text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevronDown" size={16} className="text-ink-4 transition-transform duration-200 ease-[cubic-bezier(.4,0,.6,1)] group-open/f:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

/** iOS round checkbox, 22px, brand fill with an ink check when on. */
function Box({ on }: { on: boolean }) {
  return (
    <span className={cn("grid h-[22px] w-[22px] shrink-0 place-items-center circle border-[1.5px] transition-colors duration-150", on ? "border-brand bg-brand text-ink" : "border-line-strong bg-surface")} aria-hidden>
      {on ? <Icon name="check" size={13} strokeWidth={2.75} /> : null}
    </span>
  );
}

function Toggle({ href, on, label, count }: { href: string; on: boolean; label: string; count?: number }) {
  return (
    <Link href={href} rel="nofollow" aria-pressed={on} className={cn("-mx-2 flex min-h-[40px] items-center gap-3 rounded-sm px-2 text-[15px] transition-colors hover:bg-surface-2 active:bg-surface-3", on ? "font-semibold text-ink" : "text-ink-2")}>
      <Box on={on} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? <span className="shrink-0 text-[12px] text-ink-3 tabular-nums">{count}</span> : null}
    </Link>
  );
}

function CheckList({ base, sp, param, values }: { base: string; sp: SP; param: string; values: { value: string; label: string; count?: number }[] }) {
  const cur = many(sp[param]);
  const shown = values.slice(0, 12);
  return (
    <ul>
      {shown.map((v) => (
        <li key={v.value}>
          <Toggle href={toggleHref(base, sp, param, v.value)} on={cur.includes(v.value)} label={v.label} count={v.count} />
        </li>
      ))}
    </ul>
  );
}

/** Filter chip (§10.2): capsule, surface-3 at rest on white, brand-tint with a check when on. */
function Chip({ href, on, label, count, follow }: { href: string; on: boolean; label: string; count?: number; follow?: boolean }) {
  return (
    <Link
      href={href}
      rel={follow ? undefined : "nofollow"}
      aria-pressed={on}
      className={cn(
        "inline-flex h-9 items-center gap-1 circle px-3.5 text-[14px] transition-[background-color,transform] duration-150 active:scale-[.97]",
        on ? "bg-brand-tint font-semibold text-ink" : "bg-surface-3 font-medium text-ink-2 hover:bg-[#e9edf2] hover:text-ink",
      )}
    >
      {on ? (
        <span className={s.chipCheck}>
          <Icon name="check" size={16} strokeWidth={2.5} />
        </span>
      ) : null}
      {label}
      {count !== undefined ? <span className="ml-0.5 text-[12px] font-normal text-ink-3 tabular-nums">{count}</span> : null}
    </Link>
  );
}
