"use client";
/** Slow scroll drift for decorative art: moves `by` px over the first 500px of
 *  scroll. Off with reduced motion. Compositor-only (transform). */
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { ReactNode } from "react";

export function Parallax({ children, className, by = 40 }: { children: ReactNode; className?: string; by?: number }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, reduce ? 0 : by]);
  return (
    <m.div aria-hidden className={className} style={{ y }}>
      {children}
    </m.div>
  );
}
