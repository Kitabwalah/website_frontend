"use client";
/**
 * Rolling number (brief v3 §11.2 stepper-change, app AnimatedCount): the old
 * value leaves 8px up, the new one enters from 8px below; direction flips when
 * the number goes down. Tabular figures so the width does not jump.
 */
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { ease, ms } from "./tokens";

export function NumberRoll({ value, format, className }: { value: number; format?: (n: number) => string; className?: string }) {
  // Derive the roll direction from the previous value (state, not a ref, so render stays pure).
  const [last, setLast] = useState({ value, dir: 1 });
  if (last.value !== value) setLast({ value, dir: value > last.value ? 1 : -1 });
  const dir = last.value !== value ? (value > last.value ? 1 : -1) : last.dir;
  const text = format ? format(value) : String(value);
  return (
    <span className={cn("relative inline-flex overflow-hidden tabular-nums", className)}>
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <m.span
          key={text}
          custom={dir}
          variants={{
            enter: (d: number) => ({ y: 8 * d, opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: -8 * d, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: ms.fast, ease: ease.out }}
          className="inline-block"
        >
          {text}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
