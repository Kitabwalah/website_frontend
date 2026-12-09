"use client";
/**
 * The home hero (brief v3 §10.5): every live poster (home banners + category
 * posters) in an Apple-store rail. Desktop: 760x380 posters, r-2xl, the rail
 * starts at the content edge and bleeds off the right so the next one peeks;
 * round paddles under it. Phones: full-width swipe with page dots. Posters are
 * shown whole on their edge colour, never cropped. No autoplay.
 */
import Image from "next/image";
import Link from "next/link";
import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Banner } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { spring } from "@/components/motion/tokens";
import { actionHref } from "./links";

/** Left inset that lines the rail up with the 1280 container (gutters 16 / 24 / 32). */
export const RAIL_INSET = "px-4 md:px-6 xl:px-[max(32px,calc((100vw-var(--container-site))/2+32px))]";
export const RAIL_SCROLL_PAD = "scroll-px-4 md:scroll-px-6 xl:scroll-px-[max(32px,calc((100vw-var(--container-site))/2+32px))]";

export function Paddles({ onPrev, onNext, atStart, atEnd, className }: { onPrev: () => void; onNext: () => void; atStart: boolean; atEnd: boolean; className?: string }) {
  const b = "press grid h-9 w-9 place-items-center circle bg-paddle text-ink/60 transition-opacity hover:text-ink disabled:opacity-35";
  return (
    <div className={cn("hidden gap-3 md:flex", className)}>
      <button type="button" onClick={onPrev} disabled={atStart} aria-label="Previous" className={b}>
        <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
      </button>
      <button type="button" onClick={onNext} disabled={atEnd} aria-label="Next" className={b}>
        <Icon name="chevronRight" size={18} strokeWidth={2.4} />
      </button>
    </div>
  );
}

/** Scroll state for a horizontal rail. */
export function useRail() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ atStart: true, atEnd: false, index: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const first = el.children[0] as HTMLElement | undefined;
      const step = first ? first.offsetWidth + 12 : el.clientWidth;
      setState({ atStart: el.scrollLeft < 8, atEnd: el.scrollLeft + el.clientWidth > el.scrollWidth - 8, index: Math.round(el.scrollLeft / Math.max(1, step)) });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const by = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const first = el.children[0] as HTMLElement | undefined;
    el.scrollBy({ left: dir * (first ? first.offsetWidth + 20 : el.clientWidth * 0.8), behavior: "smooth" });
  };
  const to = (i: number) => {
    const el = ref.current;
    const child = el?.children[i] as HTMLElement | undefined;
    if (el && child) el.scrollTo({ left: child.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft), behavior: "smooth" });
  };
  return { ref, ...state, by, to };
}

export function PosterStrip({ posters, label = "Offers" }: { posters: Banner[]; label?: string }) {
  const { ref: railRef, atStart, atEnd, index, by, to } = useRail();
  if (!posters.length) return null;

  return (
    <section aria-roledescription="carousel" aria-label={label} className="relative">
      <div
        ref={railRef}
        // slop-ok[scroll-snap]: poster carousel, swipe on touch screens (brief v3 §10.5)
        className={cn("no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-4 pt-1 md:gap-5", RAIL_INSET, RAIL_SCROLL_PAD)}
      >
        {posters.map((b, i) => {
          const href = actionHref(b);
          const img = (
            <span
              // slop-ok[rounded]: brief v3 §6.1 r-xl posters on phones, r-2xl on desktop; .lift is §6.2 e1
              className="lift relative block aspect-[2/1] overflow-hidden rounded-xl bg-surface-2 md:rounded-2xl"
              style={{ backgroundColor: b.colors?.sides || undefined }}
            >
              <Image src={b.imageUrl} alt={b.title || "Offer"} fill sizes="(max-width: 768px) calc(100vw - 32px), 760px" className="object-contain" priority={i < 2} />
            </span>
          );
          return (
            <div key={`${b.id}-${i}`} className="w-[calc(100vw-32px)] shrink-0 snap-start md:w-[600px] lg:w-[760px]" aria-roledescription="slide" aria-label={`${i + 1} of ${posters.length}`}>
              {href ? (
                href.startsWith("http") ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="block">{img}</a>
                ) : (
                  <Link href={href} className="block">{img}</Link>
                )
              ) : (
                img
              )}
            </div>
          );
        })}
      </div>
      {posters.length > 1 ? (
        <div className={cn("flex items-center justify-center md:justify-end", RAIL_INSET)}>
          <div className="flex items-center gap-2 md:hidden" role="tablist" aria-label="Choose poster">
            {posters.map((b, i) => (
              <button key={`${b.id}-${i}`} type="button" role="tab" aria-selected={i === index} aria-label={`Poster ${i + 1}`} onClick={() => to(i)} className="hit-44 grid h-1.5 place-items-center">
                <m.span layout transition={spring.snappy} className={cn("block h-1.5 circle", i === index ? "w-5 bg-ink" : "w-1.5 bg-line-strong")} />
              </button>
            ))}
          </div>
          <Paddles onPrev={() => by(-1)} onNext={() => by(1)} atStart={atStart} atEnd={atEnd} />
        </div>
      ) : null}
    </section>
  );
}
