"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Banner } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { actionHref } from "./links";

/** Swipe / arrow carousel. Never autoplays (design brief). */
/** `compact` caps the banner height on listing pages so products stay above the fold. */
export function BannerCarousel({ banners, priority = false, label = "Offers", compact = false }: { banners: Banner[]; priority?: boolean; label?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  if (!banners.length) return null;
  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const n = (i + banners.length) % banners.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      // slop-ok[rounded]: brief v3 §6.1 r-xl / r-2xl poster; .lift is §6.2 e1
      className={cn("group relative overflow-hidden", compact ? "rounded-lg" : "lift rounded-xl md:rounded-2xl")}
    >
      <div /* slop-ok[scroll-snap]: horizontal product rail or gallery, standard swipe behaviour */ ref={ref} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
        {banners.map((b, i) => {
          const href = actionHref(b);
          const external = href?.startsWith("http");
          const body = (
            <div className="flex w-full justify-center" style={{ backgroundColor: b.colors?.sides || undefined }}>
              <div className={compact ? "relative aspect-[2/1] w-full max-w-[400px]" : "relative aspect-[2/1] w-full max-w-[760px]"}>
                <Image src={b.imageUrl} alt={b.title || "Offer"} fill sizes="(max-width: 800px) 100vw, 760px" className="object-contain" priority={priority && i === 0} />
              </div>
            </div>
          );
          return (
            <div key={b.id} className="w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${i + 1} of ${banners.length}`}>
              {href ? (
                external ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="block">{body}</a>
                ) : (
                  <Link href={href} className="block">{body}</Link>
                )
              ) : (
                body
              )}
            </div>
          );
        })}
      </div>
      {banners.length > 1 ? (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous banner" className="material-control absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center circle text-ink opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:grid">
            <Icon name="chevronLeft" />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next banner" className="material-control absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center circle text-ink opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:grid">
            <Icon name="chevronRight" />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {banners.map((b, i) => (
              <button key={b.id} type="button" onClick={() => go(i)} aria-label={`Show banner ${i + 1}`} aria-current={i === index ? "true" : undefined} className={cn("h-1.5 circle transition-[width] duration-200", i === index ? "w-5 bg-ink" : "w-1.5 bg-ink/30")} />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
