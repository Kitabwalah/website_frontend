"use client";
/**
 * In-view reveal. Use sparingly (brief v3 §3.6: no fade-up on every section):
 * one block below the fold per page at most. Runs once, 12px rise + fade.
 */
import { m } from "motion/react";
import type { ReactNode } from "react";
import { spring } from "./tokens";

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ ...spring.smooth, delay }}
    >
      {children}
    </m.div>
  );
}
