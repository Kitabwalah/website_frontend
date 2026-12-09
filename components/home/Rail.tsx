"use client";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { RAIL_INSET, RAIL_SCROLL_PAD, useRail } from "./PosterStrip";

/**
 * Horizontal product rail (brief v3 §13.1): native swipe on touch, round
 * control-material paddles over the covers on hover (desktop). `bleed` lines
 * the first card up with the container and lets the rail run off the right
 * edge (use it outside a Container).
 */
export function RailScroller({ children, label, bleed = false }: { children: ReactNode; label: string; bleed?: boolean }) {
  const { ref: railRef, atStart, atEnd, by } = useRail();
  const btn = "material-control press absolute top-[34%] z-10 hidden h-10 w-10 place-items-center circle text-ink opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100 focus-visible:opacity-100 disabled:!opacity-0 md:grid";
  return (
    <div className="group/rail relative">
      <div
        ref={railRef}
        role="list"
        aria-label={label}
        // slop-ok[scroll-snap]: horizontal product rail, standard swipe behaviour
        className={cn("no-scrollbar flex snap-x gap-2.5 overflow-x-auto scroll-smooth pb-1 sm:gap-3", bleed && cn(RAIL_INSET, RAIL_SCROLL_PAD))}
      >
        {children}
      </div>
      <button type="button" onClick={() => by(-1)} disabled={atStart} aria-label="Scroll left" className={cn(btn, bleed ? "left-4 xl:left-[max(16px,calc((100vw-var(--container-site))/2+12px))]" : "-left-3")}>
        <Icon name="chevronLeft" strokeWidth={2.2} />
      </button>
      <button type="button" onClick={() => by(1)} disabled={atEnd} aria-label="Scroll right" className={cn(btn, bleed ? "right-4 xl:right-6" : "-right-3")}>
        <Icon name="chevronRight" strokeWidth={2.2} />
      </button>
    </div>
  );
}
