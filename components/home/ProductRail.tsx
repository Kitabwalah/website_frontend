import Link from "next/link";
import type { ProductCard as P } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";
import { Icon } from "@/components/ui/Icon";
import { RailScroller } from "./Rail";

/** A titled product rail with a "See all" link. Hidden when empty. */
export function ProductRail({ title, items, href, seeAllLabel = "See all" }: { title: string; items: P[]; href?: string; seeAllLabel?: string }) {
  if (!items.length) return null;
  return (
    <section className="rounded-lg bg-surface p-3 sm:p-4" aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-[17px] font-extrabold leading-tight text-ink sm:text-xl">{title}</h2>
        {href ? (
          <Link href={href} className="flex shrink-0 items-center gap-0.5 text-[13px] font-bold text-ink-2 hover:underline">
            {seeAllLabel}
            <Icon name="chevronRight" size={14} />
          </Link>
        ) : null}
      </div>
      <RailScroller label={title}>
        {items.map((p) => (
          <div role="listitem" key={p.id} className="snap-start [&>article]:h-full">
            <ProductCard p={p} layout="rail" />
          </div>
        ))}
      </RailScroller>
    </section>
  );
}
