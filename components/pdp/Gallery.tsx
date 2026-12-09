"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ImageVersions } from "@/lib/types";
import { img } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { iconBtn, kitStyles as s } from "@/components/checkout/kit";

/** Product gallery: thumbnails + hover zoom on desktop, swipe on touch,
 *  click for a full-screen lightbox. */
export function Gallery({ images, title, badge, actions }: { images: ImageVersions[]; title: string; badge?: string | null; actions?: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const n = images.length;

  const show = useCallback(
    (i: number) => {
      const next = (i + n) % n;
      setActive(next);
      const el = stripRef.current;
      if (el) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    },
    [n],
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") setActive((a) => (a + 1) % n);
      if (e.key === "ArrowLeft") setActive((a) => (a - 1 + n) % n);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox, n]);

  if (!n) {
    return (
      /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
      <div className="relative grid aspect-square place-items-center rounded-xl bg-surface text-ink-4 md:rounded-2xl">
        <Icon name="book" size={64} />
        {actions ? <div className="absolute right-3 top-3 flex flex-col gap-2">{actions}</div> : null}
      </div>
    );
  }

  const main = images[active];
  const big = img(main, "original") ?? img(main, "large");

  return (
    <div className="flex flex-col gap-3">
      {n > 1 ? (
        <ul className="no-scrollbar order-2 hidden gap-2 overflow-x-auto p-0.5 md:flex" aria-label="Product images">
          {images.map((v, i) => (
            <li key={i}>
              <button
                type="button"
                onMouseEnter={() => show(i)}
                onClick={() => show(i)}
                aria-label={`Image ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                className={cn("relative block h-16 w-16 overflow-hidden rounded-sm bg-surface transition-shadow", i === active ? "ring-2 ring-ink" : "ring-1 ring-line hover:ring-line-strong")}
              >
                <Image src={img(v, "thumbnail") ?? ""} alt="" fill sizes="64px" className="object-contain p-1.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative order-1 min-w-0">
        {/* Desktop: hover zoom. */}
        <button
          type="button"
          // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
          className="relative hidden aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl bg-surface md:block"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
          onClick={() => setLightbox(true)}
          aria-label="Open full-size image"
        >
          <Image src={img(main, "large") ?? ""} alt={title} fill priority sizes="(max-width: 1280px) 45vw, 560px" className={cn("object-contain p-10 transition-opacity duration-200", s.coverSettle, zoom ? "opacity-0" : "opacity-100")} />
          {zoom && big ? (
            <span
              aria-hidden
              className="absolute inset-0 bg-no-repeat"
              style={{ backgroundImage: `url("${big}")`, backgroundSize: "220%", backgroundPosition: `${zoom.x}% ${zoom.y}%` }}
            />
          ) : null}
          {badge ? <span className="absolute left-4 top-4 inline-flex h-[22px] items-center rounded-xs bg-surface-3 px-2 text-[12px] font-semibold text-ink-2">{badge}</span> : null}
        </button>
        {actions ? <div className="absolute right-4 top-4 z-[2] flex flex-col gap-2">{actions}</div> : null}

        {/* Touch: swipe strip. */}
        <div className="relative md:hidden">
          <div
            ref={stripRef}
            // slop-ok[scroll-snap,rounded]: swipe gallery, standard behaviour; brief v3 §6.1 radius scale
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-xl bg-surface"
            onScroll={(e) => {
              const el = e.currentTarget;
              const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
              if (i !== active) setActive(i);
            }}
          >
            {images.map((v, i) => (
              <button type="button" key={i} onClick={() => setLightbox(true)} className="relative aspect-square w-full shrink-0 snap-start" aria-label={`Open image ${i + 1}`}>
                <Image src={img(v, "large") ?? ""} alt={i === 0 ? title : ""} fill priority={i === 0} sizes="100vw" className="object-contain p-6" />
              </button>
            ))}
          </div>
          {actions ? <div className="absolute right-3 top-3 flex flex-col gap-2">{actions}</div> : null}
          {badge ? <span className="absolute left-3 top-3 inline-flex h-[22px] items-center rounded-xs bg-surface-3 px-2 text-[12px] font-semibold text-ink-2">{badge}</span> : null}
          {n > 1 ? (
            <div className="mt-3 flex justify-center gap-2">
              {images.map((_, i) => (
                <span key={i} className={cn("h-1.5 circle transition-[width] duration-300", i === active ? "w-5 bg-ink" : "w-1.5 bg-line-strong")} />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {lightbox ? (
        <div className="fixed inset-0 z-[80] flex flex-col bg-surface" role="dialog" aria-modal="true" aria-label={`${title} images`}>
          <div className="flex items-center justify-between p-3 text-ink">
            <span className="pl-2 text-[15px] font-semibold tabular-nums">{active + 1} of {n}</span>
            <button type="button" onClick={() => setLightbox(false)} aria-label="Close" className={iconBtn()}>
              <Icon name="close" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={big ?? ""} alt={title} fill sizes="100vw" className="object-contain p-4" />
            {n > 1 ? (
              <>
                {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                <button type="button" onClick={() => setActive((a) => (a - 1 + n) % n)} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg bg-surface text-ink">
                  <Icon name="chevronLeft" />
                </button>
                {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                <button type="button" onClick={() => setActive((a) => (a + 1) % n)} aria-label="Next image" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg bg-surface text-ink">
                  <Icon name="chevronRight" />
                </button>
              </>
            ) : null}
          </div>
          {n > 1 ? (
            <ul className="no-scrollbar flex justify-center gap-2 overflow-x-auto p-3">
              {images.map((v, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} className={cn("relative block h-14 w-14 overflow-hidden rounded-sm bg-surface-2", i === active ? "ring-2 ring-ink" : "ring-1 ring-line")}>
                    <Image src={img(v, "thumbnail") ?? ""} alt="" fill sizes="56px" className="object-contain p-1" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
