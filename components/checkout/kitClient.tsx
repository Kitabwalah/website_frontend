"use client";
/** Client pieces of the commerce kit: number roll (§11.2), toggle (§10.14),
 *  segmented control (§10.7), large stepper (§10.10), checkout progress (§10.23). */
import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import s from "./kit.module.css";

/** Rolls the value when it changes: up for a bigger number, down for smaller. */
export function NumberRoll({ value, display, className }: { value: number; display?: ReactNode; className?: string }) {
  const [state, setState] = useState({ value, dir: 0, n: 0 });
  if (state.value !== value) setState({ value, dir: value > state.value ? 1 : -1, n: state.n + 1 });
  return (
    <span className={cn("inline-block overflow-hidden align-bottom tabular-nums", className)}>
      <span key={state.n} className={state.dir === 0 ? undefined : state.dir > 0 ? s.rollUp : s.rollDown}>
        {display ?? value}
      </span>
    </span>
  );
}

/** iOS switch, 51x31; binary settings only. */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn("relative h-[31px] w-[51px] shrink-0 circle transition-colors duration-200 disabled:opacity-50", on ? "bg-[#10a760]" : "bg-line")}
    >
      <span
        // slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover)
        className={cn("absolute left-[2px] top-[2px] h-[27px] w-[27px] circle bg-surface shadow-[var(--shadow-control)]", s.thumb)}
        style={{ transform: `translateX(${on ? 20 : 0}px)` }}
      />
    </button>
  );
}

/** Segmented control: equal segments, a sliding thumb, radiogroup keys. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  onWhite = true,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
  onWhite?: boolean;
}) {
  const idx = options.findIndex((o) => o.value === value);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (d: number) => {
    const next = (Math.max(0, idx) + d + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
      className={cn("relative grid rounded-[10px] p-[2px]", onWhite ? "bg-[#e9edf2]" : "bg-surface-3", size === "sm" ? "h-8" : "h-9")}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      }}
    >
      {idx >= 0 ? (
        <span
          aria-hidden
          // slop-ok[rounded,shadow]: brief v3 §6.1 iOS radius scale; v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover)
          className={cn("absolute bottom-[2px] left-[2px] top-[2px] rounded-[8px] bg-surface shadow-[var(--shadow-control)]", s.thumb)}
          style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
        />
      ) : null}
      {options.map((o, i) => {
        const on = i === idx;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn("relative z-[1] truncate px-2 text-[13px] transition-[color,font-weight] duration-150", on ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Large stepper (§10.10): h40, surface-3, trash at the minimum when removable. */
export function Stepper({ qty, max, onChange, label, removable = true, busy }: { qty: number; max?: number; onChange: (q: number) => void; label: string; removable?: boolean; busy?: boolean }) {
  const atMin = qty <= 1;
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <div className={cn("inline-flex h-10 w-[120px] items-center rounded-md bg-surface-3 text-ink", busy && "opacity-70")} aria-busy={busy || undefined}>
      <button
        type="button"
        // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
        className="grid h-10 w-10 place-items-center rounded-md transition-[background-color,transform] active:scale-90 disabled:opacity-35"
        aria-label={atMin && removable ? `Remove ${label}` : `Decrease quantity of ${label}`}
        disabled={atMin && !removable}
        onClick={() => onChange(qty - 1)}
      >
        <Icon name={atMin && removable ? "trash" : "minus"} size={18} strokeWidth={atMin && removable ? 1.75 : 2.25} className={atMin && removable ? "text-bad" : undefined} />
      </button>
      <span className="flex-1 text-center font-display text-[17px] font-semibold" aria-live="polite">
        <NumberRoll value={qty} />
      </span>
      <button
        type="button"
        // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
        className="grid h-10 w-10 place-items-center rounded-md transition-[background-color,transform] active:scale-90 disabled:opacity-35"
        aria-label={`Increase quantity of ${label}`}
        disabled={max !== undefined && qty >= max}
        onClick={() => onChange(qty + 1)}
      >
        <Icon name="plus" size={18} strokeWidth={2.25} />
      </button>
    </div>
  );
}

/** Cart, Address, Payment: three capsules, no step numbers (§10.23). */
export function ProgressCapsule({ steps, current, done }: { steps: string[]; current: number; done: boolean[] }) {
  return (
    <div aria-label="Checkout progress">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((st, i) => (
          <span key={st} className="h-1 overflow-hidden circle bg-line">
            <span className={cn("block h-full circle bg-brand", s.fill)} style={{ transform: `scaleX(${done[i] ? 1 : i === current ? 0.5 : 0})` }} />
          </span>
        ))}
      </div>
      <ol className="mt-2 grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((st, i) => (
          <li key={st} aria-current={i === current ? "step" : undefined} className={cn("text-[12px]", i === current ? "font-semibold text-ink" : done[i] ? "font-medium text-ink-2" : "text-ink-3")}>
            {st}
          </li>
        ))}
      </ol>
    </div>
  );
}
