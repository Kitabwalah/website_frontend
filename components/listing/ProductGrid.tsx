import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCard as P } from "@/lib/types";

export function ProductGrid({ items, priorityCount = 4, cols = "listing" }: { items: P[]; priorityCount?: number; cols?: "listing" | "wide" }) {
  return (
    <ul className={cols === "wide" ? "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4 xl:grid-cols-6" : "grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5"}>
      {items.map((p, i) => (
        <li key={p.id} className="[&>article]:h-full">
          <ProductCard p={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
