"use client";
/**
 * Large stepper (brief v3 §10.10): h40, grey fill, 40px hit areas, rolling
 * value. At the minimum, − becomes a trash glyph when `onRemove` is given,
 * otherwise it is disabled.
 */
import { Icon } from "./Icon";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { cn } from "@/lib/format";

export function Stepper({ value, onChange, min = 1, max = 99, onRemove, label = "Quantity", disabled, className }: { value: number; onChange: (v: number) => void; min?: number; max?: number; onRemove?: () => void; label?: string; disabled?: boolean; className?: string }) {
  const atMin = value <= min;
  return (
    // slop-ok[rounded]: brief v3 §6.1 r-md
    <div role="group" aria-label={label} className={cn("inline-flex h-10 w-[120px] items-center rounded-md bg-surface-3 text-ink", disabled && "opacity-50", className)}>
      <button
        type="button"
        disabled={disabled || (atMin && !onRemove)}
        onClick={() => (atMin ? onRemove?.() : onChange(value - 1))}
        aria-label={atMin && onRemove ? "Remove" : "Decrease"}
        className="press grid h-10 w-10 place-items-center disabled:opacity-35"
      >
        <Icon name={atMin && onRemove ? "trash" : "minus"} size={18} strokeWidth={2} />
      </button>
      <span className="flex-1 text-center text-[17px] font-semibold" aria-live="polite">
        <NumberRoll value={value} />
      </span>
      <button type="button" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="Increase" className="press grid h-10 w-10 place-items-center disabled:opacity-35">
        <Icon name="plus" size={18} strokeWidth={2} />
      </button>
    </div>
  );
}
