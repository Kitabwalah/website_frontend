"use client";
/**
 * Scale pop on a trigger (app PopOnChange; brief v3 §11.2 cart badge bump).
 * Re-mounts its child wrapper when `trigger` changes and springs from `scale`
 * back to 1. Never pops on first paint.
 */
import { m } from "motion/react";
import type { ReactNode } from "react";
import { spring } from "./tokens";

export function Bump({ trigger, scale = 1.35, className, children }: { trigger: number | string; scale?: number; className?: string; children: ReactNode }) {
  return (
    <m.span key={trigger} initial={trigger === 0 ? false : { scale }} animate={{ scale: 1 }} transition={spring.bouncy} className={className}>
      {children}
    </m.span>
  );
}
