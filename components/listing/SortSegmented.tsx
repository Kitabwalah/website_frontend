"use client";
/** Desktop sort as a segmented control (§10.7). Real links underneath, so it
 *  works without JavaScript; the thumb moves at once, before the page loads. */
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/format";
import { kitStyles as s } from "@/components/checkout/kit";
import type { SortItem } from "./SortTabs";

export function SortSegmented({ items }: { items: SortItem[] }) {
  const current = Math.max(0, items.findIndex((i) => i.on));
  const [picked, setPicked] = useState<{ from: number; to: number } | null>(null);
  const idx = picked && picked.from === current ? picked.to : current;
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <nav aria-label="Sort products" className="relative grid h-9 rounded-[10px] bg-[#e9edf2] p-[2px]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      <span
        aria-hidden
        // slop-ok[rounded,shadow]: brief v3 §6.1 iOS radius scale; v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover)
        className={cn("absolute bottom-[2px] left-[2px] top-[2px] rounded-[8px] bg-surface shadow-[var(--shadow-control)]", s.thumb)}
        style={{ width: `calc((100% - 4px) / ${items.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {items.map((it, i) => (
        <Link
          key={it.key}
          href={it.href}
          rel="nofollow"
          scroll={false}
          aria-current={it.on ? "true" : undefined}
          title={it.label}
          onClick={() => setPicked({ from: current, to: i })}
          className={cn("relative z-[1] grid place-items-center truncate px-2 text-[13px] transition-colors duration-150", i === idx ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink")}
        >
          {it.short}
        </Link>
      ))}
    </nav>
  );
}
