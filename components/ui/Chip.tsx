"use client";
/**
 * Filter / category chip (brief v3 §10.2): capsule, white on the page or grey
 * on white; selected = brand tint with a check that grows in.
 */
import { AnimatePresence, m } from "motion/react";
import type { ButtonHTMLAttributes } from "react";
import { Icon } from "./Icon";
import { cn } from "@/lib/format";
import { spring } from "@/components/motion/tokens";

export function Chip({ selected = false, count, onWhite = false, removable = false, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; count?: number | string; onWhite?: boolean; removable?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      // slop-ok[rounded]: brief v3 §6.1 chips are capsules
      className={cn("press inline-flex h-[34px] shrink-0 items-center gap-1 rounded-full px-3.5 text-[14px] transition-colors sm:h-9", selected ? "bg-brand-tint font-semibold text-ink" : cn("font-medium text-ink-2 hover:text-ink", onWhite ? "bg-surface-3 hover:bg-fill" : "bg-surface hover:bg-surface-3"), className)}
      {...rest}
    >
      <AnimatePresence initial={false}>
        {selected && !removable ? (
          <m.span key="check" initial={{ width: 0, opacity: 0 }} animate={{ width: 16, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={spring.snappy} className="inline-flex overflow-hidden">
            <Icon name="check" size={16} strokeWidth={2.2} />
          </m.span>
        ) : null}
      </AnimatePresence>
      {children}
      {count != null ? <span className="text-[12px] font-medium text-ink-3">{count}</span> : null}
      {removable ? <Icon name="close" size={16} strokeWidth={2} className="-mr-1" /> : null}
    </button>
  );
}
