"use client";
/**
 * Home hero carousel, like the app's Home banner (BannerCarousel.tsx): one
 * slide at a time, advancing every 3.5s with a quick slide. Slides are the
 * live posters (home banners + category posters) shown whole on their edge
 * colour, plus a same-day slide drawn in code (SameDaySlide).
 *
 * Autoplay pauses on hover, keyboard focus, touch, when the tab is hidden,
 * when the hero is scrolled off screen, and with the pause button. Reduced
 * motion: no autoplay. Swipe on touch (scroll snap), arrows on desktop, dots.
 */
import Image from "next/image";
import Link from "next/link";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Banner } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { useHydrated } from "@/lib/useHydrated";
import { actionHref } from "./links";
import { SameDaySlide, useSameDayPromo } from "./SameDaySlide";

const AUTOPLAY_MS = 3500;
const TOUCH_REST_MS = 5000;

type Slide = { kind: "poster"; banner: Banner } | { kind: "sameday" };

function PosterSlide({ b, priority }: { b: Banner; priority: boolean }) {
  const href = actionHref(b);
  // Art drifts a few px against the scroll; the poster edge never moves.
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 14]);
  const img = (
    <span className="relative block h-full w-full overflow-hidden" style={{ backgroundColor: b.colors?.sides || undefined }}>
      <m.span className="absolute inset-0 block origin-center scale-[1.03]" style={{ y }}>
        <Image src={b.imageUrl} alt={b.title || "Offer"} fill sizes="(max-width: 768px) calc(100vw - 32px), 1216px" className="object-contain" priority={priority} />
      </m.span>
    </span>
  );
  if (!href) return img;
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="block h-full">
      {img}
    </a>
  ) : (
    <Link href={href} className="block h-full">
      {img}
    </Link>
  );
}

function PauseGlyph({ paused }: { paused: boolean }) {
  return paused ? (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
      <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5Z" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
      <rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
      <rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
    </svg>
  );
}

export function HeroCarousel({ posters, label = "Offers" }: { posters: Banner[]; label?: string }) {
  const hydrated = useHydrated();
  const sameDay = useSameDayPromo();
  const showSameDay = !hydrated || !sameDay.hide;
  const slides: Slide[] = posters.map((banner) => ({ kind: "poster", banner }));
  // The same-day slide sits second so the first paint is a live poster.
  if (showSameDay) slides.splice(Math.min(1, slides.length), 0, { kind: "sameday" });
  const n = slides.length;

  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [touch, setTouch] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const touchTimer = useRef<number | undefined>(undefined);

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el || !n) return;
      const next = ((i % n) + n) % n;
      el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
    },
    [n, reduce],
  );

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [n]);

  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState !== "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting), { threshold: 0.25 });
    if (root.current) io.observe(root.current);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      window.clearTimeout(touchTimer.current);
    };
  }, []);

  const running = hydrated && n > 1 && !reduce && !userPaused && !hover && !focus && !touch && !hidden && !offscreen;

  // A fresh timer per slide, so a manual move restarts the wait.
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [running, index, go]);

  if (!n) return null;

  return (
    <section
      data-track-section="home-hero"
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      className="group/hero relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setFocus(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocus(false)}
      onTouchStart={() => {
        window.clearTimeout(touchTimer.current);
        setTouch(true);
      }}
      onTouchEnd={() => {
        window.clearTimeout(touchTimer.current);
        touchTimer.current = window.setTimeout(() => setTouch(false), TOUCH_REST_MS);
      }}
    >
      {/* slop-ok[rounded]: brief v3 §6.1 r-xl poster on phones, r-2xl on desktop; .lift is §6.2 e1 */}
      <div className="lift relative overflow-hidden rounded-xl bg-surface-2 md:rounded-2xl">
        <div
          ref={track}
          aria-live={running ? "off" : "polite"}
          // slop-ok[scroll-snap]: hero carousel, swipe on touch screens like the app banner
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {slides.map((s, i) => (
            <div
              key={s.kind === "poster" ? `p-${s.banner.id}-${i}` : "sameday"}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`}
              inert={hydrated && i !== index ? true : undefined}
              className="aspect-[2/1] w-full shrink-0 snap-start md:aspect-auto md:h-[340px] lg:h-[400px]"
            >
              {s.kind === "poster" ? <PosterSlide b={s.banner} priority={i === 0} /> : <SameDaySlide active={i === index} promo={sameDay} />}
            </div>
          ))}
        </div>
        {n > 1 ? (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="material-control absolute left-4 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center circle text-ink opacity-0 transition-opacity group-hover/hero:opacity-100 focus-visible:opacity-100 md:grid">
              <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="material-control absolute right-4 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center circle text-ink opacity-0 transition-opacity group-hover/hero:opacity-100 focus-visible:opacity-100 md:grid">
              <Icon name="chevronRight" size={18} strokeWidth={2.4} />
            </button>
          </>
        ) : null}
      </div>
      {n > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-3">
          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.kind === "poster" ? `d-${s.banner.id}-${i}` : "d-sameday"}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className="hit-44 grid h-1.5 place-items-center"
              >
                <span className={cn("block h-1.5 circle transition-[width,background-color] duration-300", i === index ? "w-5 bg-ink" : "w-1.5 bg-line-strong")} />
              </button>
            ))}
          </div>
          {hydrated && !reduce ? (
            <button
              type="button"
              onClick={() => setUserPaused((v) => !v)}
              aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
              className="hit-44 grid h-6 w-6 place-items-center circle bg-surface-3 text-ink-2 hover:text-ink"
            >
              <PauseGlyph paused={userPaused} />
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
