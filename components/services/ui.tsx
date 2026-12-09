"use client";
/** Small building blocks shared by the service pages. Tokens only, no shadows. */
import Link from "next/link";
import { useEffect, useRef, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";

/** True once the persisted session has loaded and a token exists. */
export function useSignedIn(): { ready: boolean; signedIn: boolean } {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  return { ready: hydrated, signedIn: hydrated && !!token };
}

export function PageTitle({ title, intro, action }: { title: string; intro?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-[28px]">{title}</h1>
        {intro ? <p className="mt-1.5 max-w-2xl text-[15px] text-ink-3">{intro}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className, action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn("rounded-sm border border-line bg-surface p-4 sm:p-5", className)}>
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-bold text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

type Tone = "ok" | "warn" | "bad" | "info" | "muted";
const toneClass: Record<Tone, string> = {
  ok: "bg-ok-ground text-ok",
  warn: "bg-warn-ground text-warn",
  bad: "bg-bad-ground text-bad",
  info: "bg-yellow-ground text-ink-2",
  muted: "bg-surface-2 text-ink-3 border border-line",
};
export function StatusPill({ label, tone = "info" }: { label: string; tone?: Tone }) {
  return <span className={cn("inline-flex h-6 items-center whitespace-nowrap rounded-sm px-2 text-[12px] font-bold", toneClass[tone])}>{label}</span>;
}

/** Status words to tones across tickets, orders, requests and donations. */
export function toneFor(status: string | null | undefined): Tone {
  const s = String(status ?? "").toLowerCase();
  if (/(completed|delivered|resolved|received|approved|active|listed|ordered|ready|paid|confirmed)/.test(s)) return "ok";
  if (/(cancel|reject|unavailable|failed|closed)/.test(s)) return s === "closed" ? "muted" : "bad";
  if (/(pending|review|requested|awaiting|new|open|submitted)/.test(s)) return "warn";
  return "info";
}

export function FieldLabel({ children, htmlFor, optional }: { children: ReactNode; htmlFor?: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-semibold text-ink-2">
      {children}
      {optional ? <span className="font-normal text-ink-4"> (optional)</span> : null}
    </label>
  );
}

export function Textarea({ label, error, hint, id, optional, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string | null; hint?: string; optional?: boolean }) {
  const tid = id ?? rest.name;
  return (
    <div>
      {label ? <FieldLabel htmlFor={tid} optional={optional}>{label}</FieldLabel> : null}
      <textarea
        id={tid}
        className={cn(
          "min-h-[96px] w-full rounded-sm border bg-surface px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-4 outline-none transition-colors focus:border-ink-2",
          error ? "border-bad" : "border-line-strong",
          className,
        )}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error ? <span className="mt-1 block text-[12px] text-bad">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-ink-3">{hint}</span> : null}
    </div>
  );
}

export function Select({ label, id, children, className, optional, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; optional?: boolean }) {
  const sid = id ?? rest.name;
  return (
    <div>
      {label ? <FieldLabel htmlFor={sid} optional={optional}>{label}</FieldLabel> : null}
      <div className="relative">
        <select
          id={sid}
          className={cn("h-11 w-full appearance-none rounded-sm border border-line-strong bg-surface pl-3 pr-9 text-[15px] text-ink outline-none focus:border-ink-2", className)}
          {...rest}
        >
          {children}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
      </div>
    </div>
  );
}

/** Single-choice chips (radio group semantics). */
export function Chips<T extends string>({ label, value, options, onChange, name }: { label?: string; value: T | null; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void; name: string }) {
  return (
    <fieldset>
      {label ? <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">{label}</legend> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "inline-flex cursor-pointer select-none flex-col rounded-sm border px-3 py-2 text-[13px] transition-colors",
                on ? "border-ink bg-yellow-ground font-bold text-ink" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3",
              )}
            >
              <input type="radio" name={name} value={o.value} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
              <span>{o.label}</span>
              {o.hint ? <span className="text-[11px] font-normal text-ink-3">{o.hint}</span> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Shown instead of signed-in content. Opens the shared login modal. */
export function LoginPrompt({ title, body, reason, bare }: { title: string; body?: string; reason?: string; bare?: boolean }) {
  const openLogin = useAuth((s) => s.openLogin);
  return (
    <div className={cn("flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between", !bare && "rounded-sm border border-line bg-surface p-5")}>
      <div>
        <h2 className="text-[16px] font-bold text-ink">{title}</h2>
        {body ? <p className="mt-0.5 text-sm text-ink-3">{body}</p> : null}
      </div>
      <Button onClick={() => openLogin(reason ?? title)}>Log in</Button>
    </div>
  );
}

export function SubNav({ items, current }: { items: { href: string; label: string }[]; current: string }) {
  return (
    <nav className="no-scrollbar -mx-3 mb-5 flex gap-1 overflow-x-auto border-b border-line px-3 sm:mx-0 sm:px-0" aria-label="Section">
      {items.map((i) => {
        const on = i.href === current;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[14px] font-semibold", on ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink")}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-sm border border-line bg-surface p-4">
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton mt-2 h-3.5 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-sm bg-bad-ground px-4 py-3 text-sm text-bad" role="alert">
      <span>{text}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="font-bold underline underline-offset-2">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function InfoNote({ children, icon = "info" }: { children: ReactNode; icon?: IconName }) {
  return (
    <div className="flex gap-2.5 rounded-sm bg-yellow-ground px-3.5 py-3 text-[13px] text-ink-2">
      <Icon name={icon} size={18} className="mt-px shrink-0" />
      <div>{children}</div>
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
