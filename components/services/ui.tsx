"use client";
/**
 * Building blocks shared by the service pages, to brief v3 (DESIGN_DIRECTION
 * §10): white cards on the grey page with no outline, iOS segmented controls,
 * option cards, grouped inset lists, capsule chips and a service hero band in
 * each service's own hue. Semantic tokens only.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui/Icon";
import { capsule, control, primaryCta, r12, r16, r20, thumb } from "./shape";
export { primaryCta };
import m from "./motion.module.css";

/** True once the persisted session has loaded and a token exists. */
export function useSignedIn(): { ready: boolean; signedIn: boolean } {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  return { ready: hydrated, signedIn: hydrated && !!token };
}

/* ---------------- Service hues ---------------- */
export type Hue = "print" | "used" | "request" | "sameday" | "brand" | "neutral";
const HUE: Record<Hue, { band: string; deep: string; accent: string; tile: string; ring: string; soft: string }> = {
  print: { band: "bg-print-tint", deep: "text-print-deep", accent: "text-print", tile: "bg-print-tint text-print", ring: "ring-print", soft: "bg-print-tint" },
  used: { band: "bg-used-tint", deep: "text-used-deep", accent: "text-used-deep", tile: "bg-used-tint text-used-deep", ring: "ring-used", soft: "bg-used-tint" },
  request: { band: "bg-request-tint", deep: "text-request-deep", accent: "text-request", tile: "bg-request-tint text-request", ring: "ring-request", soft: "bg-request-tint" },
  sameday: { band: "bg-sameday-tint", deep: "text-sameday-deep", accent: "text-sameday", tile: "bg-sameday-tint text-sameday-deep", ring: "ring-sameday", soft: "bg-sameday-tint" },
  brand: { band: "bg-brand-tint", deep: "text-ink", accent: "text-ink", tile: "bg-brand-tint text-ink", ring: "ring-ink", soft: "bg-brand-tint-2" },
  neutral: { band: "bg-surface-3", deep: "text-ink", accent: "text-ink-2", tile: "bg-surface-3 text-ink-2", ring: "ring-ink", soft: "bg-surface-2" },
};
export const hue = (h: Hue) => HUE[h];

/**
 * Full-bleed hero band in a service hue (DESIGN_DIRECTION §13.6 to 13.8):
 * Large title in the hue's deep ink, one line of intro, actions and the
 * service illustration on the right. `overlap` leaves room for the cards
 * below to start inside the band.
 */
export function ServiceHero({
  tone = "neutral",
  title,
  intro,
  actions,
  art,
  overlap = false,
  compact = false,
  children,
}: {
  tone?: Hue;
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  art?: ReactNode;
  overlap?: boolean;
  compact?: boolean;
  children?: ReactNode;
}) {
  const h = HUE[tone];
  return (
    <section className={cn("relative overflow-hidden", h.band)}>
      <div className={cn("mx-auto grid w-full max-w-[var(--container-site)] items-center gap-6 px-4 md:px-6 xl:px-8", art ? "md:grid-cols-[minmax(0,1fr)_auto]" : "", compact ? "pb-8 pt-7 md:pb-10 md:pt-10" : "pb-10 pt-8 md:pb-14 md:pt-12", overlap && "pb-24 md:pb-28")}>
        <div className={cn("min-w-0", m.rise)}>
          <h1 className={cn("text-[34px] font-bold leading-[40px] tracking-[-0.012em] md:text-[48px] md:leading-[52px]", h.deep)}>{title}</h1>
          {intro ? <p className="mt-3 max-w-[58ch] text-[16px] leading-6 text-ink-2 md:text-[17px] md:leading-[26px]">{intro}</p> : null}
          {actions ? <div className="mt-5 flex flex-wrap items-center gap-2.5">{actions}</div> : null}
          {children}
        </div>
        {art ? <div className="pointer-events-none relative hidden justify-self-end md:block">{art}</div> : null}
      </div>
    </section>
  );
}

/** Page title for pages without a hero band (Large title, optional intro and action). */
export function PageTitle({ title, intro, action }: { title: string; intro?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[34px] font-bold leading-[40px] tracking-[-0.012em] text-ink md:text-[40px] md:leading-[46px]">{title}</h1>
        {intro ? <p className="mt-2 max-w-[60ch] text-[16px] leading-6 text-ink-2">{intro}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** White grouped card on the page ground. No outline; hairlines only inside. */
export function Panel({ title, children, className, action, sub }: { title?: string; children: ReactNode; className?: string; action?: ReactNode; sub?: ReactNode }) {
  return (
    <section className={cn(r20, "bg-surface p-5 sm:p-6", className)}>
      {title ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold leading-[25px] text-ink">{title}</h2>
            {sub ? <p className="mt-1 text-[14px] leading-5 text-ink-3">{sub}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/* ---------------- Status ---------------- */
type Tone = "ok" | "warn" | "bad" | "info" | "muted";
const toneClass: Record<Tone, string> = {
  ok: "bg-ok-ground text-ok",
  warn: "bg-warn-ground text-warn",
  bad: "bg-bad-ground text-bad",
  info: "bg-info-ground text-info",
  muted: "bg-surface-3 text-ink-2",
};
const toneDot: Record<Tone, string> = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", info: "bg-info", muted: "bg-ink-3" };
export function StatusPill({ label, tone = "info" }: { label: string; tone?: Tone }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xs px-2 text-[12px] font-semibold", toneClass[tone])}>
      <span className={cn("circle h-1.5 w-1.5", toneDot[tone])} aria-hidden />
      {label}
    </span>
  );
}

/** Status words to tones across tickets, orders, requests and donations. */
export function toneFor(status: string | null | undefined): Tone {
  const s = String(status ?? "").toLowerCase();
  if (/(completed|delivered|resolved|received|approved|active|listed|ordered|paid)/.test(s)) return "ok";
  if (/(confirmed|printing|ready|in_progress|progress|scheduled|picked)/.test(s)) return "info";
  if (/(cancel|reject|unavailable|failed)/.test(s)) return "bad";
  if (/closed/.test(s)) return "muted";
  if (/(pending|review|requested|awaiting|new|open|submitted)/.test(s)) return "warn";
  return "info";
}

/* ---------------- Form fields ---------------- */
const fieldBase = cn(r12, "w-full border bg-surface px-3.5 text-[16px] text-ink placeholder:text-ink-4 outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/25");

export function FieldLabel({ children, htmlFor, optional }: { children: ReactNode; htmlFor?: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[14px] font-semibold text-ink">
      {children}
      {optional ? <span className="font-normal text-ink-3"> (optional)</span> : null}
    </label>
  );
}

function FieldNote({ error, hint }: { error?: string | null; hint?: string }) {
  if (error) return <span className="mt-1.5 flex items-center gap-1 text-[13px] text-bad"><Icon name="info" size={14} />{error}</span>;
  if (hint) return <span className="mt-1.5 block text-[13px] text-ink-3">{hint}</span>;
  return null;
}

/** Text input, h48, the v3 field (replaces the shared Input on service pages). */
export function Field({ className, label, error, hint, id, optional, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string | null; hint?: string; optional?: boolean }) {
  const auto = useId();
  const fid = id ?? rest.name ?? auto;
  return (
    <div>
      {label ? <FieldLabel htmlFor={fid} optional={optional}>{label}</FieldLabel> : null}
      <input id={fid} className={cn(fieldBase, "h-12", error ? "border-bad" : "border-line", className)} aria-invalid={error ? true : undefined} {...rest} />
      <FieldNote error={error} hint={hint} />
    </div>
  );
}

export function Textarea({ label, error, hint, id, optional, className, counter, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string | null; hint?: string; optional?: boolean; counter?: boolean }) {
  const auto = useId();
  const tid = id ?? rest.name ?? auto;
  const len = typeof rest.value === "string" ? rest.value.length : null;
  return (
    <div>
      {label ? <FieldLabel htmlFor={tid} optional={optional}>{label}</FieldLabel> : null}
      <div className="relative">
        <textarea id={tid} className={cn(fieldBase, "min-h-[104px] py-3 leading-6", error ? "border-bad" : "border-line", counter && "pb-7", className)} aria-invalid={error ? true : undefined} {...rest} />
        {counter && len !== null && rest.maxLength ? (
          <span className="pointer-events-none absolute bottom-2 right-3 text-[12px] tabular-nums text-ink-3">
            {len}/{rest.maxLength}
          </span>
        ) : null}
      </div>
      <FieldNote error={error} hint={hint} />
    </div>
  );
}

export function Select({ label, id, children, className, optional, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; optional?: boolean }) {
  const auto = useId();
  const sid = id ?? rest.name ?? auto;
  return (
    <div>
      {label ? <FieldLabel htmlFor={sid} optional={optional}>{label}</FieldLabel> : null}
      <div className="relative">
        <select id={sid} className={cn(fieldBase, "h-12 appearance-none border-line pr-10", className)} {...rest}>
          {children}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
      </div>
    </div>
  );
}

/* ---------------- Choice controls ---------------- */

function arrowNav<T>(e: KeyboardEvent, values: T[], value: T | null, onChange: (v: T) => void) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const i = value === null ? -1 : values.indexOf(value);
  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
  const next = values[(i + step + values.length) % values.length];
  onChange(next);
  const group = e.currentTarget as HTMLElement;
  requestAnimationFrame(() => (group.querySelector(`[data-v="${String(next)}"]`) as HTMLElement | null)?.focus());
}

/**
 * iOS segmented control (DESIGN_DIRECTION §10.7). A radiogroup with a white
 * thumb that slides between equal segments. With no value, no segment is
 * selected and the thumb is hidden: nothing is pre-selected.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  name,
  size = "md",
  className,
}: {
  label?: string;
  value: T | null;
  options: { value: T; label: string; sub?: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  name: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const lid = useId();
  const idx = value === null ? -1 : options.findIndex((o) => o.value === value);
  const hasSub = options.some((o) => o.sub);
  const h = hasSub ? "h-[56px]" : size === "lg" ? "h-11" : "h-9";
  return (
    <div className={className}>
      {label ? <p id={lid} className="mb-2 text-[15px] font-semibold text-ink">{label}</p> : null}
      <div
        role="radiogroup"
        aria-labelledby={label ? lid : undefined}
        aria-label={label ? undefined : name}
        onKeyDown={(e) => arrowNav(e, options.filter((o) => !o.disabled).map((o) => o.value), value, onChange)}
        className={cn(r12, "relative grid bg-[#e9edf2] p-0.5", m.vars)}
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        <span
          aria-hidden
          className={cn(thumb, control, "absolute bottom-0.5 left-0.5 top-0.5 bg-surface transition-[transform,opacity] duration-300 motion-reduce:transition-none")}
          style={{
            width: `calc((100% - 4px) / ${options.length})`,
            transform: `translateX(${Math.max(idx, 0) * 100}%)`,
            opacity: idx < 0 ? 0 : 1,
            transitionTimingFunction: "var(--spring-snappy)",
          }}
        />
        {options.map((o, i) => {
          const on = i === idx;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              data-v={o.value}
              tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
              disabled={o.disabled}
              onClick={() => onChange(o.value)}
              className={cn("relative z-[1] flex min-w-0 flex-col items-center justify-center px-2 text-center transition-colors duration-150 disabled:opacity-40", h)}
            >
              <span className={cn("max-w-full truncate text-[14px] leading-5", on ? "font-semibold text-ink" : "font-medium text-ink-2")}>{o.label}</span>
              {o.sub ? <span className={cn("max-w-full truncate text-[12px] leading-4 tabular-nums", on ? "text-ink-2" : "text-ink-3")}>{o.sub}</span> : null}
            </button>
          );
        })}
      </div>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
    </div>
  );
}

/**
 * Option cards with a price delta (DESIGN_DIRECTION §10.22): 2px ring in the
 * service hue, a check top-right, radiogroup semantics, nothing pre-selected.
 */
export function OptionCards<T extends string>({
  label,
  value,
  options,
  onChange,
  name,
  tone = "print",
  // slop-ok[three-up]: option cards are choices in a form, not a feature row
  cols = "grid-cols-2 sm:grid-cols-3",
}: {
  label?: string;
  value: T | null;
  options: { value: T; label: string; sub?: string; icon?: IconName; disabled?: boolean }[];
  onChange: (v: T) => void;
  name: string;
  tone?: Hue;
  cols?: string;
}) {
  const lid = useId();
  const h = HUE[tone];
  return (
    <div>
      {label ? <p id={lid} className="mb-2 text-[15px] font-semibold text-ink">{label}</p> : null}
      <div role="radiogroup" aria-labelledby={label ? lid : undefined} aria-label={label ? undefined : name} onKeyDown={(e) => arrowNav(e, options.filter((o) => !o.disabled).map((o) => o.value), value, onChange)} className={cn("grid gap-2.5", cols, m.vars)}>
        {options.map((o, i) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              data-v={o.value}
              tabIndex={on || (value === null && i === 0) ? 0 : -1}
              disabled={o.disabled}
              onClick={() => onChange(o.value)}
              className={cn(
                r12,
                "relative flex min-h-[72px] items-center gap-3 border bg-surface px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[.97] disabled:opacity-40",
                on ? cn("border-transparent bg-brand-tint-2 ring-2", h.ring) : "border-line hover:border-line-strong",
              )}
            >
              {o.icon ? (
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-sm", h.tile)}>
                  <Icon name={o.icon} size={18} />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-5 text-ink">{o.label}</span>
                {o.sub ? <span className="mt-0.5 block text-[13px] leading-[18px] tabular-nums text-ink-3">{o.sub}</span> : null}
              </span>
              <span className={cn("circle grid h-5 w-5 shrink-0 place-items-center border-[1.5px]", on ? cn("border-transparent", tone === "print" ? "bg-print" : "bg-ink") : "border-line-strong")} aria-hidden>
                {on ? <Icon name="check" size={12} strokeWidth={3} className={cn("text-surface", m.dot)} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Single-choice chips (radio group semantics), capsule style (§10.2). Nothing pre-selected. */
export function Chips<T extends string>({ label, value, options, onChange, name }: { label?: string; value: T | null; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void; name: string }) {
  return (
    <fieldset>
      {label ? <legend className="mb-2 text-[14px] font-semibold text-ink">{label}</legend> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                capsule,
                "inline-flex min-h-9 cursor-pointer select-none items-center gap-1.5 px-3.5 py-1.5 text-[14px] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-focus",
                on ? "bg-brand-tint font-semibold text-ink" : "bg-surface-3 font-medium text-ink-2 hover:bg-[#e9edf2]",
              )}
            >
              <input type="radio" name={name} value={o.value} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
              <span className={cn("grid overflow-hidden transition-[width] duration-200", on ? "w-4" : "w-0")} aria-hidden>
                <Icon name="check" size={16} strokeWidth={2.25} />
              </span>
              <span>{o.label}</span>
              {o.hint ? <span className="text-[12px] font-normal text-ink-3">{o.hint}</span> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Large stepper (§10.10), h44, value rolls on change. */
export function Stepper({ value, min = 1, max, onChange, label, unit }: { value: number; min?: number; max: number; onChange: (n: number) => void; label: string; unit?: (n: number) => string }) {
  return (
    <div className={cn(r12, "inline-flex h-11 items-center bg-surface-3")} role="group" aria-label={label}>
      <button type="button" className="grid h-11 w-11 place-items-center text-ink transition-transform active:scale-[.88] disabled:text-ink-4" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
        <Icon name="minus" size={18} />
      </button>
      <span className="min-w-[4.5ch] text-center text-[17px] font-semibold tabular-nums text-ink" aria-live="polite">
        <AnimatedNumber value={value} format={(n) => (unit ? unit(n) : String(n))} />
      </span>
      <button type="button" className="grid h-11 w-11 place-items-center text-ink transition-transform active:scale-[.88] disabled:text-ink-4" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

/**
 * AnimatedCount from the app: the new value rolls in from below (or above
 * when it falls) and pops once. Never animates on mount.
 */
export function AnimatedNumber({ value, format = String, pop = false }: { value: number; format?: (n: number) => string; pop?: boolean }) {
  const prev = useRef(value);
  const [state, setState] = useState({ v: value, dir: 1, n: 0 });
  useEffect(() => {
    if (prev.current === value) return;
    const dir = value > prev.current ? 1 : -1;
    prev.current = value;
    setState((s) => ({ v: value, dir, n: s.n + 1 }));
  }, [value]);
  const text = format(state.v);
  if (state.n === 0) return <span className="tabular-nums">{text}</span>;
  return (
    <span key={state.n} className={cn("tabular-nums", m.roll, pop && m.pop)} style={{ ["--dir" as string]: state.dir }}>
      {text}
    </span>
  );
}

/* ---------------- Grouped inset list (§10.12) ---------------- */
export function Group({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <div className={className}>
      {title ? <h3 className="mb-2 px-1 text-[20px] font-semibold text-ink">{title}</h3> : null}
      <ul className={cn(r16, "overflow-hidden bg-surface")}>{children}</ul>
    </div>
  );
}

export function Row({ icon, tone = "neutral", title, sub, trailing, href, onClick, last }: { icon?: IconName; tone?: Hue; title: ReactNode; sub?: ReactNode; trailing?: ReactNode; href?: string; onClick?: () => void; last?: boolean }) {
  const inner = (
    <>
      {icon ? (
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-sm", HUE[tone].tile)}>
          <Icon name={icon} size={18} />
        </span>
      ) : null}
      <span className={cn("flex min-h-[56px] min-w-0 flex-1 items-center gap-3 py-3 pr-4", !last && "border-b border-line-soft")}>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold leading-[22px] text-ink">{title}</span>
          {sub ? <span className="mt-0.5 block text-[14px] leading-5 text-ink-3">{sub}</span> : null}
        </span>
        {trailing ?? (href || onClick ? <Icon name="chevronRight" size={16} className="shrink-0 text-ink-4" /> : null)}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3.5 pl-4 text-left transition-colors duration-150 active:bg-surface-3";
  return (
    <li>
      {href ? (
        <Link href={href} className={cn(cls, "hover:bg-surface-2")}>{inner}</Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(cls, "hover:bg-surface-2")}>{inner}</button>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </li>
  );
}

/* ---------------- Buttons used on service pages ---------------- */
/** Shown instead of signed-in content. Opens the shared login modal. */
export function LoginPrompt({ title, body, reason, bare, art }: { title: string; body?: string; reason?: string; bare?: boolean; art?: ReactNode }) {
  const openLogin = useAuth((s) => s.openLogin);
  return (
    <div className={cn("flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left", !bare && cn(r20, "bg-surface p-6"))}>
      {art ?? (
        <span className="circle grid h-14 w-14 shrink-0 place-items-center bg-surface-3 text-ink-3">
          <Icon name="user" size={26} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="text-[20px] font-semibold leading-[25px] text-ink">{title}</h2>
        {body ? <p className="mt-1 text-[15px] leading-[22px] text-ink-2">{body}</p> : null}
      </div>
      <button type="button" onClick={() => openLogin(reason ?? title)} className={primaryCta("h-11 w-full px-6 text-[16px] shadow-none sm:w-auto")}>
        Log in
      </button>
    </div>
  );
}

/** Section switcher as an iOS segmented control of links (scrolls on narrow screens). */
export function SubNav({ items, current }: { items: { href: string; label: string }[]; current: string }) {
  return (
    <nav className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4 md:mx-0 md:px-0" aria-label="Section">
      <div className={cn(r12, "inline-flex min-w-max gap-0.5 bg-[#e9edf2] p-0.5")}>
        {items.map((i) => {
          const on = i.href === current;
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={on ? "page" : undefined}
              className={cn(thumb, "flex h-9 items-center whitespace-nowrap px-4 text-[14px] transition-[background-color,color,box-shadow] duration-200", on ? cn("bg-surface font-semibold text-ink", control) : "font-medium text-ink-2 hover:text-ink")}
            >
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn(r16, "bg-surface p-4")}>
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton mt-2.5 h-3.5 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className={cn(r12, "flex items-center justify-between gap-3 bg-bad-ground px-4 py-3 text-[14px] text-bad")} role="alert">
      <span className="flex items-start gap-2">
        <Icon name="info" size={18} className="mt-px shrink-0" />
        {text}
      </span>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="shrink-0 font-semibold underline underline-offset-2">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function InfoNote({ children, icon = "info", tone = "info" }: { children: ReactNode; icon?: IconName; tone?: "info" | "ok" | "warn" }) {
  const t = tone === "ok" ? "bg-ok-ground text-ok" : tone === "warn" ? "bg-warn-ground text-warn" : "bg-info-ground text-info";
  return (
    <div className={cn(r12, "flex gap-2.5 px-4 py-3 text-[14px] leading-5", t)}>
      <Icon name={icon} size={18} className="mt-px shrink-0" />
      <div className="text-ink-2 [&_a]:font-semibold [&_a]:text-link">{children}</div>
    </div>
  );
}

/** Empty state (§10.17): illustration or glyph, Title 2, one line, actions. */
export function Empty({ art, icon = "info", title, body, action }: { art?: ReactNode; icon?: IconName; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[420px] flex-col items-center px-4 py-10 text-center">
      {art ?? (
        <span className="circle grid h-16 w-16 place-items-center bg-surface-3 text-ink-3">
          <Icon name={icon} size={28} />
        </span>
      )}
      <h3 className="mt-4 text-[22px] font-bold leading-7 tracking-[-0.004em] text-ink">{title}</h3>
      {body ? <p className="mt-1.5 text-[15px] leading-[22px] text-ink-2">{body}</p> : null}
      {action ? <div className="mt-5 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">{action}</div> : null}
    </div>
  );
}

export function rupeesFromPaise(paise: number | null | undefined): string {
  const n = (Number(paise) || 0) / 100;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** When the form appeared, for isBotSubmission's "faster than a person" check. */
export function useStartedAt() {
  const r = useRef(0);
  useEffect(() => {
    r.current = Date.now();
  }, []);
  return r;
}
