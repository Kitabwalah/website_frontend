import type { HTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

export function Container({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[var(--container-site)] px-3 sm:px-4 lg:px-6", className)} {...rest} />;
}

/** White-ish card on the grey page, the app's surface pattern. No shadow. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-sm bg-surface", className)} {...rest} />;
}

export function SectionHeading({ title, action, className }: { title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-4", className)}>
      <h2 className="text-lg font-extrabold leading-tight text-ink sm:text-xl">{title}</h2>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function Input({ className, label, error, hint, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string | null; hint?: string }) {
  const inputId = id ?? rest.name;
  return (
    <label className="block" htmlFor={inputId}>
      {label ? <span className="mb-1 block text-[13px] font-semibold text-ink-2">{label}</span> : null}
      <input
        id={inputId}
        className={cn(
          "h-11 w-full rounded-sm border bg-surface px-3 text-[15px] text-ink placeholder:text-ink-4 outline-none transition-colors focus:border-ink-2",
          error ? "border-bad" : "border-line-strong",
          className,
        )}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error ? <span className="mt-1 block text-[12px] text-bad">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-ink-3">{hint}</span> : null}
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

export function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon ? <div className="mb-4 text-ink-4">{icon}</div> : null}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {body ? <p className="mt-1 max-w-sm text-sm text-ink-3">{body}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
