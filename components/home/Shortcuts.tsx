"use client";
import { asset } from "@/lib/assets";
/**
 * The four service tiles (brief v3 §10.4): each a small poster in its own hue
 * (§5.4) with the app's art, Apple's card hover, and the home page's one
 * authored scroll moment (§11.4 "Service tiles assemble"): as the row enters
 * the viewport, each tile's art rises from 24px lower and 0.96 scale, tiles
 * staggered left to right; the printer's paper slides up, the scooter rides
 * 16px right, the magnifier settles. Tile frames never move. Reduced motion:
 * art at rest.
 */
import Image from "next/image";
import Link from "next/link";
import { m, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { BookStack, Magnifier, Scooter, ScooterSpeed } from "./ServiceArt";

type Tone = "print" | "used" | "sameday" | "request";

const TONES: Record<Tone, { tile: string; deep: string }> = {
  print: { tile: "bg-print-tint", deep: "text-print-deep" },
  used: { tile: "bg-used-tint", deep: "text-used-deep" },
  sameday: { tile: "bg-sameday-tint", deep: "text-sameday-deep" },
  request: { tile: "bg-request-tint", deep: "text-request-deep" },
};

const TILES: { href: string; label: string; sub: string; tone: Tone }[] = [
  { href: "/print", label: "Print store", sub: "Upload a PDF, get prints delivered", tone: "print" },
  { href: "/used-books", label: "Used books", sub: "Buy, sell or donate", tone: "used" },
  { href: "/same-day", label: "Same-day delivery", sub: "Where your pincode allows", tone: "sameday" },
  { href: "/book-request", label: "Request a book", sub: "Tell us what you cannot find", tone: "request" },
];

/** Progress of tile `i` within the section's entry, staggered by 0.06 each. */
function useTileProgress(p: MotionValue<number>, i: number) {
  return useTransform(p, [i * 0.06, 0.82 + i * 0.06], [0, 1], { clamp: true });
}

function Art({ tone, p, still }: { tone: Tone; p: MotionValue<number>; still: boolean }) {
  const y = useTransform(p, [0, 1], [24, 0]);
  const scale = useTransform(p, [0, 1], [0.96, 1]);
  const paper = useTransform(p, [0, 1], [18, 0]);
  const ride = useTransform(p, [0, 1], [-16, 0]);
  const glass = useTransform(p, [0, 1], [0.9, 1]);
  const s = (v: MotionValue<number>, rest: number) => (still ? rest : v);

  let body: ReactNode;
  if (tone === "print") {
    body = (
      <div className="relative h-full w-full">
        {/* A fresh sheet rising out of the printer, behind the art. */}
        {/* slop-ok[rounded]: tiny paper corner, part of the illustration */}
        <m.span style={{ y: s(paper, 0) }} className="absolute left-[34%] top-[2%] h-[34%] w-[34%] -rotate-6 rounded-[3px] bg-surface ring-1 ring-ink/5">
          <span className="absolute inset-x-[18%] top-[22%] h-[6%] circle bg-print/30" />
          <span className="absolute inset-x-[18%] top-[40%] h-[6%] w-1/2 circle bg-print/20" />
        </m.span>
        <Image src={asset("/illustrations/printer.webp")} alt="" fill sizes="(max-width: 768px) 120px, 190px" className="object-contain object-bottom" />
      </div>
    );
  } else if (tone === "used") {
    body = <Image src={asset("/illustrations/books-box.webp")} alt="" fill sizes="(max-width: 768px) 110px, 170px" className="object-contain object-bottom" />;
  } else if (tone === "sameday") {
    body = (
      <div className="relative flex h-full w-full items-end text-sameday-deep">
        <ScooterSpeed className="absolute inset-0 h-full w-full text-sameday" />
        <m.div style={{ x: s(ride, 0) }} className="absolute inset-0">
          <Scooter className="h-full w-full" />
        </m.div>
      </div>
    );
  } else {
    body = (
      <div className="relative h-full w-full">
        <BookStack className="absolute inset-0 h-full w-full" />
        <m.div style={{ scale: s(glass, 1) }} className="absolute right-[2%] top-[4%] h-[52%] w-[44%] origin-top-left">
          <Magnifier className="h-full w-full" />
        </m.div>
      </div>
    );
  }

  return (
    <m.div style={{ y: s(y, 0), scale: s(scale, 1) }} className="h-full w-full origin-bottom">
      {body}
    </m.div>
  );
}

function Tile({ t, i, progress, still }: { t: (typeof TILES)[number]; i: number; progress: MotionValue<number>; still: boolean }) {
  const p = useTileProgress(progress, i);
  const tone = TONES[t.tone];
  // Raster art bleeds off the corner; the drawn art sits inside the tile so it is never clipped.
  const art =
    t.tone === "sameday"
      ? "bottom-3 right-2 h-[44%] w-[62%] sm:bottom-4 sm:right-4 sm:h-[50%] sm:w-[56%]"
      : t.tone === "request"
        ? "bottom-3 right-3 h-[46%] w-[54%] sm:bottom-4 sm:right-5 sm:h-[54%] sm:w-[48%]"
        : "-bottom-3 -right-3 h-[60%] w-[62%] sm:h-[72%]";
  return (
    <Link
      href={t.href}
      // slop-ok[rounded]: brief v3 §6.1 r-xl service tiles; .lift carries the §6.2 e1 and e1-hover shadows
      className={cn("lift press-card group relative block h-[168px] overflow-hidden rounded-xl p-3.5 sm:h-[208px] sm:p-5", tone.tile)}
    >
      <span className="relative z-10 block max-w-[78%]">
        <span className={cn("block text-[17px] font-semibold leading-[22px] tracking-[-0.02em] sm:text-[24px] sm:font-bold sm:leading-[30px] sm:tracking-[-0.004em]", tone.deep)}>{t.label}</span>
        <span className={cn("mt-1 line-clamp-2 block text-[13px] leading-[18px] opacity-80 sm:text-[15px] sm:leading-[20px]", tone.deep)}>{t.sub}</span>
      </span>
      {/* slop-ok[hover-scale]: brief v3 §10.4, the tile art rises 4px on hover inside the tile */}
      <span aria-hidden className={cn("pointer-events-none absolute transition-transform duration-300 ease-[var(--ease-apple-out)] group-hover:-translate-y-1", art)}>
        <Art tone={t.tone} p={p} still={still} />
      </span>
      <span className={cn("absolute bottom-3.5 left-3.5 z-10 grid h-7 w-7 place-items-center circle bg-surface sm:bottom-5 sm:left-5 sm:h-8 sm:w-8", tone.deep)} aria-hidden>
        <Icon name="chevronRight" size={16} strokeWidth={2.2} />
      </span>
    </Link>
  );
}

/** Links to the app's own services. */
export function Shortcuts() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // The art rests in the server HTML. The scroll link only starts when the row
  // begins below the fold, so art that is already on screen never jumps.
  const [linked, setLinked] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setLinked(!e.isIntersecting && e.boundingClientRect.top > 0);
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.6"] });
  return (
    <nav ref={ref} aria-label="Services" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
      {TILES.map((t, i) => (
        <Tile key={t.href} t={t} i={i} progress={scrollYProgress} still={!!reduce || !linked} />
      ))}
    </nav>
  );
}
