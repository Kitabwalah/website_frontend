"use client";
/**
 * The home hero: every live poster (home banners + category posters) in one
 * wide strip. Two posters per view on desktop, one and a peek on phones.
 * Moves only on swipe or the arrows; nothing changes on a timer.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Banner } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { actionHref } from "./links";

export function PosterStrip({ posters, label = "Offers" }: { posters: Banner[]; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft < 8);
      setAtEnd(el.scrollLeft + el.clientWidth > el.scrollWidth - 8);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, []);

  if (!posters.length) return null;
  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: "smooth" });

  return (
    <section aria-roledescription="carousel" aria-label={label} className="relative">
      <div /* slop-ok[scroll-snap]: poster carousel, swipe on touch screens */ ref={ref} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth">
        {posters.map((b, i) => {
          const href = actionHref(b);
          const img = (
            <span className="relative block aspect-[2/1] overflow-hidden rounded-sm bg-surface-2" style={{ backgroundColor: b.colors?.sides || undefined }}>
              <Image
                src={b.imageUrl}
                alt={b.title || "Offer"}
                fill
                sizes="(max-width: 768px) 88vw, 650px"
                className="object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.02]"
                priority={i < 2}
              />
            </span>
          );
          return (
            <div key={`${b.id}-${i}`} className="w-[88%] shrink-0 snap-start md:w-[calc(50%-6px)]" aria-roledescription="slide" aria-label={`${i + 1} of ${posters.length}`}>
              {href ? (
                href.startsWith("http") ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="group block">{img}</a>
                ) : (
                  <Link href={href} className="group block">{img}</Link>
                )
              ) : (
                img
              )}
            </div>
          );
        })}
      </div>
      {posters.length > 2 ? (
        <>
          <button type="button" onClick={() => by(-1)} disabled={atStart} aria-label="Previous posters" className={cn("absolute -left-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-sm bg-header text-surface transition-opacity md:grid", atStart && "opacity-0")}>
            <Icon name="chevronLeft" size={22} />
          </button>
          <button type="button" onClick={() => by(1)} disabled={atEnd} aria-label="Next posters" className={cn("absolute -right-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-sm bg-header text-surface transition-opacity md:grid", atEnd && "opacity-0")}>
            <Icon name="chevronRight" size={22} />
          </button>
        </>
      ) : null}
    </section>
  );
}
