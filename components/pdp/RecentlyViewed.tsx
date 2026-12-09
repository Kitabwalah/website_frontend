"use client";
/** Recently viewed products, kept in localStorage on this device only. */
import { useEffect, useState } from "react";
import type { ProductCard as P } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";

const KEY = "kw-recent";
const MAX = 16;

function read(): P[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function RecentlyViewed({ current }: { current: P }) {
  const [items, setItems] = useState<P[]>([]);
  useEffect(() => {
    const prev = read().filter((p) => p && p.id !== current.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads localStorage once after mount
    setItems(prev.slice(0, 12));
    try {
      localStorage.setItem(KEY, JSON.stringify([current, ...prev].slice(0, MAX)));
    } catch {
      /* storage full or blocked */
    }
  }, [current]);
  if (!items.length) return null;
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <section className="rounded-lg bg-surface p-3 sm:p-4" aria-label="Recently viewed">
      <h2 className="mb-3 text-[21px] font-semibold text-ink sm:text-xl">Recently viewed</h2>
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {items.map((p) => (
          <ProductCard key={p.id} p={p} layout="rail" />
        ))}
      </div>
    </section>
  );
}
