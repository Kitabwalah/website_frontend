"use client";
/**
 * iOS segmented control (brief v3 §10.7): equal segments on a grey track, a
 * white thumb that slides with spring.snappy (shared layoutId). A radiogroup:
 * arrow keys move the choice. `value` may be null: nothing is pre-selected
 * unless the caller chooses (the owner's no-silent-defaults rule).
 */
import { m } from "motion/react";
import { useId, useRef } from "react";
import { cn } from "@/lib/format";
import { spring } from "@/components/motion/tokens";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({ options, value, onChange, label, size = "md", onWhite = false, className }: { options: SegmentOption<T>[]; value: T | null; onChange: (v: T) => void; label: string; size?: "sm" | "md"; onWhite?: boolean; className?: string }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.value === value);
  const move = (d: number) => {
    const n = (Math.max(0, idx) + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      // slop-ok[rounded]: brief v3 §6.1 / §10.7 segmented track r-md
      className={cn("inline-grid auto-cols-fr grid-flow-col rounded-md p-0.5", onWhite ? "bg-fill" : "bg-surface-3", size === "sm" ? "h-8" : "h-9", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn("relative z-0 px-3 text-[13px] leading-none transition-colors focus-visible:outline-offset-0", on ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink")}
          >
            {on ? (
              // slop-ok[rounded,shadow]: brief v3 §6.2 control shadow on the segmented thumb, radius track minus 2
              <m.span layoutId={`seg-${id}`} transition={spring.snappy} className="absolute inset-0 -z-10 rounded-[10px] bg-surface shadow-[var(--shadow-control)]" />
            ) : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
