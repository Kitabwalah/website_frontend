"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ImageVersions } from "@/lib/types";
import { img } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";

/** Product gallery: thumbnails + hover zoom on desktop, swipe on touch,
 *  click for a full-screen lightbox. */
export function Gallery({ images, title, badge }: { images: ImageVersions[]; title: string; badge?: string | null }) {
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
      <div className="grid aspect-square place-items-center rounded-sm border border-line bg-surface text-ink-4">
        <Icon name="book" size={64} />
      </div>
    );
  }

  const main = images[active];
  const big = img(main, "original") ?? img(main, "large");

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {n > 1 ? (
        <ul className="no-scrollbar hidden gap-2 md:flex md:max-h-[520px] md:w-[68px] md:flex-col md:overflow-y-auto" aria-label="Product images">
          {images.map((v, i) => (
            <li key={i}>
              <button
                type="button"
                onMouseEnter={() => show(i)}
                onClick={() => show(i)}
                aria-label={`Image ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                className={cn("relative block h-[68px] w-[68px] overflow-hidden rounded-sm border-2 bg-surface", i === active ? "border-ink-2" : "border-line hover:border-line-strong")}
              >
                <Image src={img(v, "thumbnail") ?? ""} alt="" fill sizes="68px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative min-w-0 flex-1">
        {/* Desktop: hover zoom. */}
        <button
          type="button"
          className="relative hidden aspect-square w-full cursor-zoom-in overflow-hidden rounded-sm border border-line bg-surface md:block"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
          onClick={() => setLightbox(true)}
          aria-label="Open full-size image"
        >
          <Image src={img(main, "large") ?? ""} alt={title} fill priority sizes="(max-width: 1280px) 45vw, 560px" className={cn("object-contain p-4 transition-opacity", zoom ? "opacity-0" : "opacity-100")} />
          {zoom && big ? (
            <span
              aria-hidden
              className="absolute inset-0 bg-no-repeat"
              style={{ backgroundImage: `url("${big}")`, backgroundSize: "220%", backgroundPosition: `${zoom.x}% ${zoom.y}%` }}
            />
          ) : null}
          {badge ? <span className="absolute left-0 top-3 rounded-r-sm bg-ink-2 px-2 py-0.5 text-[12px] font-bold text-surface">{badge}</span> : null}
        </button>

        {/* Touch: swipe strip. */}
        <div className="relative md:hidden">
          <div
            ref={stripRef}
            // slop-ok[scroll-snap]: horizontal product rail or gallery, standard swipe behaviour
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-sm border border-line bg-surface"
            onScroll={(e) => {
              const el = e.currentTarget;
              const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
              if (i !== active) setActive(i);
            }}
          >
            {images.map((v, i) => (
              <button type="button" key={i} onClick={() => setLightbox(true)} className="relative aspect-square w-full shrink-0 snap-start" aria-label={`Open image ${i + 1}`}>
                <Image src={img(v, "large") ?? ""} alt={i === 0 ? title : ""} fill priority={i === 0} sizes="100vw" className="object-contain p-3" />
              </button>
            ))}
          </div>
          {badge ? <span className="absolute left-0 top-3 rounded-r-sm bg-ink-2 px-2 py-0.5 text-[12px] font-bold text-surface">{badge}</span> : null}
          {n > 1 ? (
            <div className="mt-2 flex justify-center gap-1.5">
              {images.map((_, i) => (
                <span key={i} className={cn("h-1.5 circle transition-[width]", i === active ? "w-5 bg-ink" : "w-1.5 bg-ink/25")} />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {lightbox ? (
        <div className="fixed inset-0 z-[80] flex flex-col bg-ink/95" role="dialog" aria-modal="true" aria-label={`${title} images`}>
          <div className="flex items-center justify-between p-3 text-surface">
            <span className="text-[13px] tabular-nums">{active + 1} / {n}</span>
            <button type="button" onClick={() => setLightbox(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-sm hover:bg-surface/10">
              <Icon name="close" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={big ?? ""} alt={title} fill sizes="100vw" className="object-contain p-4" />
            {n > 1 ? (
              <>
                <button type="button" onClick={() => setActive((a) => (a - 1 + n) % n)} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-sm bg-surface text-ink">
                  <Icon name="chevronLeft" />
                </button>
                <button type="button" onClick={() => setActive((a) => (a + 1) % n)} aria-label="Next image" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-sm bg-surface text-ink">
                  <Icon name="chevronRight" />
                </button>
              </>
            ) : null}
          </div>
          {n > 1 ? (
            <ul className="no-scrollbar flex justify-center gap-2 overflow-x-auto p-3">
              {images.map((v, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} className={cn("relative block h-14 w-14 overflow-hidden rounded-sm border-2 bg-surface", i === active ? "border-brand" : "border-transparent")}>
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
