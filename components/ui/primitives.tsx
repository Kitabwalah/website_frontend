import Image from "next/image";
import type { HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

/** Content width (brief v3 §8): 1280 max, gutters 16 / 24 / 32. */
export function Container({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[var(--container-site)] px-4 md:px-6 xl:px-8", className)} {...rest} />;
}

/** White card on the grey page (iOS grouped style), r-lg, no border, no shadow at rest (brief v3 §3.1). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  // slop-ok[rounded]: brief v3 §6.1 r-lg cards
  return <div className={cn("rounded-lg bg-surface", className)} {...rest} />;
}

/** Section title (brief v3 §7 Title 1) with an optional action on the right, e.g. "See all". */
export function SectionHeading({ title, action, className, id }: { title: string; action?: ReactNode; className?: string; id?: string }) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4 sm:mb-5", className)}>
      <h2 id={id} className="text-[22px] font-bold leading-[1.2] tracking-[-0.012em] text-ink sm:text-[28px] lg:text-[32px]">{title}</h2>
      {action}
    </div>
  );
}

/** Layout-matched skeleton block; all skeletons breathe on one shared phase (brief v3 §10.16). */
export function Skeleton({ className, onWhite = false }: { className?: string; onWhite?: boolean }) {
  return <div className={cn("skeleton", onWhite && "skeleton-on-white", className)} aria-hidden />;
}

/** Text field (brief v3 §10.15): grey fill, no border at rest, brand focus ring. */
export function Input({ className, label, error, hint, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string | null; hint?: string }) {
  const inputId = id ?? rest.name;
  return (
    <label className="block" htmlFor={inputId}>
      {label ? <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">{label}</span> : null}
      <input
        id={inputId}
        className={cn(
          // slop-ok[rounded]: brief v3 §6.1 r-md inputs h44
          "h-11 w-full rounded-md border bg-surface-3 px-3.5 text-[15px] text-ink placeholder:text-ink-4 outline-none transition-[background-color,border-color,box-shadow] duration-150 focus:border-brand-focus focus:bg-surface focus:ring-2 focus:ring-brand-focus/30",
          error ? "border-bad bg-bad-ground/40" : "border-transparent",
          className,
        )}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error ? <span className="mt-1.5 block text-[12px] font-medium text-bad">{error}</span> : hint ? <span className="mt-1.5 block text-[12px] text-ink-3">{hint}</span> : null}
    </label>
  );
}

/**
 * Honeypot for every public form. Bots fill every field; people never see
 * this one. Submit handlers must drop the request if `website` has a value.
 */
export function Honeypot() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

export function isBotSubmission(form: HTMLFormElement | FormData, startedAt?: number): boolean {
  const data = form instanceof FormData ? form : new FormData(form);
  if (String(data.get("website") ?? "").trim() !== "") return true;
  // Humans take more than 1.5s to fill a form.
  if (startedAt && Date.now() - startedAt < 1500) return true;
  return false;
}

/**
 * Empty state (brief v3 §10.17, Apple bag style): optional app illustration
 * (pass `art`, a /illustrations path) or an icon, a title, one line, actions.
 */
export function EmptyState({ title, body, action, icon, art }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode; art?: string }) {
  return (
    <div className="mx-auto flex max-w-[420px] flex-col items-center px-6 py-14 text-center">
      {art ? (
        <Image src={art} alt="" width={160} height={160} className="mb-5 h-[160px] w-auto object-contain" />
      ) : icon ? (
        <div className="mb-4 grid h-16 w-16 place-items-center circle bg-surface-3 text-ink-3">{icon}</div>
      ) : null}
      <h3 className="text-[22px] font-bold leading-tight tracking-[-0.004em] text-ink">{title}</h3>
      {body ? <p className="mt-2 text-[15px] leading-snug text-ink-2">{body}</p> : null}
      {action ? <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row">{action}</div> : null}
    </div>
  );
}
