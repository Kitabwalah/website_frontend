"use client";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { MAX_LINE_QTY } from "@/lib/cart";

/** The Blinkit − qty + stepper used on cart lines. */
export function QtyStepper({ qty, max, onChange, busy, label }: { qty: number; max?: number; onChange: (q: number) => void; busy?: boolean; label: string }) {
  const cap = Math.min(MAX_LINE_QTY, max ?? MAX_LINE_QTY);
  return (
    <div className={cn("inline-flex h-8 min-w-[84px] items-center rounded-sm bg-ok text-[13px] font-bold text-surface", busy && "opacity-80")} aria-busy={busy || undefined}>
      <button type="button" className="grid h-full flex-1 place-items-center px-2" aria-label={`Decrease quantity of ${label}`} onClick={() => onChange(qty - 1)}>
        <Icon name="minus" size={14} strokeWidth={2.5} />
      </button>
      <span className="min-w-[1.5em] text-center tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        className="grid h-full flex-1 place-items-center px-2 disabled:opacity-40"
        aria-label={`Increase quantity of ${label}`}
        disabled={qty >= cap}
        onClick={() => onChange(qty + 1)}
      >
        <Icon name="plus" size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
}
