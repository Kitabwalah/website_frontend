"use client";
/**
 * Root motion setup: LazyMotion keeps the first bundle to the small `m` core and
 * fetches the feature pack after hydration; MotionConfig turns transform and
 * layout animation off for people who ask for reduced motion (brief v3 §11.6).
 * Not `strict`: other pages may use `motion.*` components and must keep working.
 */
import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./features").then((m) => m.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
