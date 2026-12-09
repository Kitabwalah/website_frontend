"use client";
/**
 * Animated pieces ported from the app (APP_PARITY §2.3): the upload scan
 * (UploadDocumentIllustration), the success tick (GreenTick.json, redrawn as
 * SVG so it needs no player), an in-view reveal and a scroll-linked progress
 * hook for the print hero. All respect prefers-reduced-motion.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/format";
import m from "./motion.module.css";

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduce(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);
  return reduce;
}

/** The app's upload scan: paper with a clip bar, pulsing text lines and a green beam. */
export function ScanIllustration({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden className={className}>
      <defs>
        <clipPath id="kw-scan-clip">
          <rect x="36" y="24" width="48" height="62" />
        </clipPath>
        <filter id="kw-scan-glow" x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <rect x="38" y="12" width="44" height="7" rx="3.5" fill="#B8EC9B" />
      <rect x="32" y="17" width="56" height="72" rx="7" fill="#F4F6F8" />
      <g className={m.pulse}>
        <rect x="41" y="30" width="24" height="5" rx="2.5" fill="#E1E7EC" />
        <rect x="41" y="42" width="30" height="5" rx="2.5" fill="#E1E7EC" />
        <rect x="74" y="42" width="9" height="5" rx="2.5" fill="#DBEAFE" />
        <rect x="41" y="54" width="14" height="5" rx="2.5" fill="#E1E7EC" />
        <rect x="58" y="54" width="20" height="5" rx="2.5" fill="#E1E7EC" />
        <rect x="41" y="66" width="32" height="5" rx="2.5" fill="#E1E7EC" />
      </g>
      <g clipPath="url(#kw-scan-clip)">
        <g className={m.beam}>
          <rect x="36" y="25" width="48" height="4" rx="2" fill="#80E060" opacity=".7" filter="url(#kw-scan-glow)" />
          <rect x="36" y="25.5" width="48" height="3" rx="1.5" fill="#A2E085" />
        </g>
      </g>
    </svg>
  );
}

// Confetti in the app palette tokens, success moment only.
const CONFETTI: { x: number; y: number; c: string; r: number; w: number; h: number }[] = [
  { x: -38, y: -30, c: "var(--color-brand)", r: 120, w: 6, h: 3 },
  { x: 36, y: -34, c: "var(--color-print)", r: -80, w: 5, h: 5 },
  { x: 44, y: 8, c: "var(--color-ok)", r: 160, w: 7, h: 3 },
  { x: -44, y: 12, c: "var(--color-sameday)", r: -140, w: 5, h: 5 },
  { x: -18, y: 42, c: "var(--color-print)", r: 90, w: 6, h: 3 },
  { x: 22, y: 40, c: "var(--color-brand)", r: -100, w: 5, h: 5 },
  { x: 2, y: -46, c: "var(--color-request)", r: 200, w: 6, h: 3 },
];

/** Success tick (the app's GreenTick): circle springs in, rings ripple, check draws, confetti. Once. */
export function SuccessTick({ size = 96, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120" fill="none" aria-hidden className={cn("overflow-visible", m.vars, className)}>
      {[0, 1].map((i) => (
        <circle key={i} r="30" stroke="#12B76A" strokeWidth="2" className={m.tickRing} style={{ ["--i" as string]: i } as CSSProperties} />
      ))}
      <circle r="30" fill="#12B76A" className={m.tickCircle} />
      <path d="M-13 1 L-4 10 L14 -9" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className={m.tickPath} />
      {CONFETTI.map((c, i) => (
        <rect key={i} x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx="1" className={m.confetti} style={{ fill: c.c, ["--x" as string]: `${c.x}px`, ["--y" as string]: `${c.y}px`, ["--r" as string]: `${c.r}deg`, ["--i" as string]: i } as CSSProperties} />
      ))}
    </svg>
  );
}

/** Rises in once when 20% of it is visible (the app's FadeInView on scroll). */
export function Reveal({ children, className, as: Tag = "div", delay = 0 }: { children: ReactNode; className?: string; as?: "div" | "section" | "li"; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} className={cn(className, seen ? m.rise : "opacity-0 motion-reduce:opacity-100")} style={{ ["--d" as string]: `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/**
 * Scroll progress 0..1 over the first `distance` px of page scroll, written to
 * a CSS variable (--p) on the element without React re-renders. Static at 1
 * (the final state) under reduced motion.
 */
export function useScrollVar<T extends HTMLElement>(distance = 320) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      el.style.setProperty("--p", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / distance));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [distance]);
  return ref;
}

export { m as motionStyles };
