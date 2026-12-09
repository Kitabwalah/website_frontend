import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCard as P } from "@/lib/types";

/** Horizontal product rail for the cart (swipe or scroll, never autoplay). */
export function CartRail({ title, items, note }: { title: string; items: P[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="rounded-sm bg-surface p-4">
      <h2 className="text-[15px] font-extrabold">{title}</h2>
      {note ? <p className="text-[13px] text-ink-3">{note}</p> : null}
      <div className="no-scrollbar -mx-1 mt-3 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {items.slice(0, 12).map((p) => (
          <ProductCard key={p.id} p={p} layout="rail" />
        ))}
      </div>
    </section>
  );
}
