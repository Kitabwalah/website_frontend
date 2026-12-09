"use client";
/** iOS switch (brief v3 §10.14), 51x31, for binary settings only (never filters). */
import { m } from "motion/react";
import { cn } from "@/lib/format";
import { spring } from "@/components/motion/tokens";

export function Toggle({ checked, onChange, label, disabled, className }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-[31px] w-[51px] shrink-0 items-center circle p-0.5 transition-colors duration-200 disabled:opacity-40", checked ? "bg-ok-bright" : "bg-line", checked ? "justify-end" : "justify-start", className)}
    >
      {/* slop-ok[shadow]: brief v3 §6.2 control shadow on the toggle knob */}
      <m.span layout transition={spring.snappy} className="block h-[27px] w-[27px] circle bg-surface shadow-[var(--shadow-control)]" />
    </button>
  );
}
