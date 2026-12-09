import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCard as P } from "@/lib/types";

/** Horizontal recommendation rail for the cart (swipe or scroll, never autoplay). */
export function CartRail({ title, items, note }: { title: string; items: P[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section aria-label={title}>
      <div className="mb-3 px-1">
        <h2 className="text-[21px] font-semibold leading-[26px] text-ink">{title}</h2>
        {note ? <p className="mt-0.5 text-[14px] text-ink-3">{note}</p> : null}
      </div>
      <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        {items.slice(0, 12).map((p) => (
          <ProductCard key={p.id} p={p} layout="rail" />
        ))}
      </div>
    </section>
  );
}
