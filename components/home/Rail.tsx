"use client";
import { useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/** Horizontal scroller with arrow buttons on desktop and native swipe on touch. */
export function RailScroller({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <div className="group/rail relative">
      <div /* slop-ok[scroll-snap]: horizontal product rail or gallery, standard swipe behaviour */ ref={ref} role="list" aria-label={label} className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto scroll-smooth pb-1">
        {children}
      </div>
      <button type="button" onClick={() => by(-1)} aria-label="Scroll left" className="absolute -left-3 top-[38%] hidden h-10 w-10 place-items-center rounded-sm border border-line-strong bg-surface text-ink opacity-0 transition-opacity group-hover/rail:opacity-100 focus-visible:opacity-100 md:grid">
        <Icon name="chevronLeft" />
      </button>
      <button type="button" onClick={() => by(1)} aria-label="Scroll right" className="absolute -right-3 top-[38%] hidden h-10 w-10 place-items-center rounded-sm border border-line-strong bg-surface text-ink opacity-0 transition-opacity group-hover/rail:opacity-100 focus-visible:opacity-100 md:grid">
        <Icon name="chevronRight" />
      </button>
    </div>
  );
}
