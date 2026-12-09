/**
 * Commerce kit, v3 (docs/research/DESIGN_DIRECTION.md §10). Server-safe pieces
 * used by listing, product, cart, checkout and account: buttons (§10.13),
 * grouped inset lists (§10.12), iOS radios and checks, badges, empty states
 * (§10.17), skeletons (§10.16) and the success tick (§11.5 fallback).
 * Client pieces (sheet, segmented, toggle, number roll) live in kitClient.tsx
 * and Sheet.tsx. Candidates to move into components/ui when shared UI is ready.
 */
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/format";
import { Icon, type IconName } from "@/components/ui/Icon";
import s from "./kit.module.css";

/* ---------- Buttons (§10.13) ---------- */

export type BtnVariant = "primary" | "secondary" | "outline" | "ghost" | "dark" | "danger";
export type BtnSize = "sm" | "md" | "lg";

const btnBase =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-display font-semibold tracking-[-0.01em] transition-[background-color,box-shadow,transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[.97] disabled:pointer-events-none aria-disabled:pointer-events-none";

const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-brand text-brand-ink hover:bg-brand-dark active:bg-brand-press disabled:bg-brand/50 disabled:text-ink/60",
  secondary: "bg-surface-3 text-ink hover:bg-[#e9edf2] disabled:opacity-50",
  outline: "border border-line bg-surface text-ink hover:bg-surface-2 disabled:opacity-50",
  ghost: "text-ink-2 hover:bg-surface-3 disabled:opacity-40",
  dark: "bg-ink text-surface hover:bg-[#2b2b2b] disabled:opacity-40",
  danger: "bg-bad-ground text-bad hover:bg-[#fddcda] disabled:opacity-50",
};

const btnSizes: Record<BtnSize, string> = {
  sm: "h-9 rounded-sm px-3.5 text-[14px]",
  // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
  md: "h-11 rounded-md px-5 text-[15px]",
  // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
  lg: "h-[52px] rounded-md px-6 text-[17px]",
};

export function btn(variant: BtnVariant = "primary", size: BtnSize = "md", extra?: string, glow = false) {
  // slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover)
  return cn(btnBase, btnVariants[variant], btnSizes[size], glow && "shadow-[var(--shadow-cta)]", extra);
}
/** Same signature as components/ui/Button's helper, so swaps are one import. */
export const buttonClass = btn;

export function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block h-[18px] w-[18px] animate-spin circle border-2 border-current border-r-transparent", className)} aria-hidden />;
}

export function Button({
  variant = "primary",
  size = "md",
  loading,
  glow,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean; glow?: boolean }) {
  return (
    <button className={btn(variant, size, cn("relative", className), glow)} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      <span className={cn("inline-flex items-center gap-2 transition-opacity duration-150", loading && "opacity-0")}>{children}</span>
      {loading ? (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
        </span>
      ) : null}
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", glow, className, ...rest }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: BtnSize; glow?: boolean }) {
  return <Link className={btn(variant, size, className, glow)} {...rest} />;
}

/** Round icon button (§10.13): surface-3 fill, or the control material over images. */
export function iconBtn(material = false, size: 36 | 40 = 40, extra?: string) {
  return cn(
    "inline-grid shrink-0 place-items-center circle text-ink transition-[background-color,transform] duration-150 active:scale-[.92] disabled:opacity-40",
    size === 36 ? "h-9 w-9" : "h-10 w-10",
    // slop-ok[glass]: control material only for round buttons over imagery (v3 §6.3)
    // slop-ok[backdrop-blur]: brief v3 §6.3 control material on round buttons over imagery
    material ? "bg-surface/70 backdrop-blur-md hover:bg-surface/90" : "bg-surface-3 hover:bg-[#e9edf2]",
    extra,
  );
}

/* ---------- Fields ---------- */

export const fieldClass =
  // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
  "h-11 w-full rounded-md border border-line bg-surface px-3.5 text-[16px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink-4 focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30 sm:text-[15px]";

export function Input({ className, label, error, hint, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string | null; hint?: string }) {
  const inputId = id ?? rest.name;
  return (
    <label className="block" htmlFor={inputId}>
      {label ? <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">{label}</span> : null}
      <input id={inputId} className={cn(fieldClass, error && "border-bad", className)} aria-invalid={error ? true : undefined} {...rest} />
      {error ? <span className="mt-1 block text-[13px] text-bad">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-ink-3">{hint}</span> : null}
    </label>
  );
}

export function Textarea({ className, label, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block">
      {label ? <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">{label}</span> : null}
      <textarea className={cn(fieldClass, "h-auto py-2.5", className)} {...rest} />
    </label>
  );
}

/* ---------- Grouped inset list (§10.12) ---------- */

export function Group({ title, action, className, children, as: As = "section", inner = false }: { title?: ReactNode; action?: ReactNode; className?: string; children: ReactNode; as?: "section" | "div"; inner?: boolean }) {
  return (
    <As className={className}>
      {title && !inner ? (
        <div className="mb-2 flex items-end justify-between gap-3 px-1">
          <h2 className="text-[20px] font-semibold leading-[25px] text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <div className="overflow-hidden rounded-lg bg-surface">
        {title && inner ? (
          <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-4">
            <h2 className="text-[17px] font-semibold leading-[22px] text-ink">{title}</h2>
            {action}
          </div>
        ) : null}
        {children}
      </div>
    </As>
  );
}

export type Tint = "print" | "used" | "sameday" | "request" | "ok" | "brand" | "slate" | "bad" | "warn";
const tintBg: Record<Tint, string> = {
  print: "bg-print-tint text-print",
  used: "bg-used-tint text-used-deep",
  sameday: "bg-sameday-tint text-sameday-deep",
  request: "bg-request-tint text-request",
  ok: "bg-ok-ground text-ok",
  brand: "bg-brand-tint text-ink",
  slate: "bg-surface-3 text-ink-2",
  bad: "bg-bad-ground text-bad",
  warn: "bg-warn-ground text-warn",
};

export function IconTile({ icon, tint = "slate", size = 32 }: { icon: IconName; tint?: Tint; size?: 32 | 40 }) {
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <span className={cn("grid shrink-0 place-items-center", size === 40 ? "h-10 w-10 rounded-md" : "h-8 w-8 rounded-[8px]", tintBg[tint])} aria-hidden>
      <Icon name={icon} size={size === 40 ? 20 : 18} />
    </span>
  );
}

/** One row of a grouped list. Renders a Link, a button or a div. */
export function Row({
  icon,
  tint,
  title,
  subtitle,
  value,
  chevron,
  href,
  onClick,
  className,
  danger,
  children,
  external,
}: {
  icon?: IconName;
  tint?: Tint;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  chevron?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
  danger?: boolean;
  children?: ReactNode;
  external?: boolean;
}) {
  const body = (
    <>
      {icon ? <IconTile icon={icon} tint={tint} /> : null}
      <span className={cn("flex min-h-[52px] min-w-0 flex-1 items-center gap-3 py-2.5", icon && "border-inherit")}>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[16px] leading-[21px] tracking-[-0.01em]", danger ? "text-bad" : "text-ink")}>{title}</span>
          {subtitle ? <span className="mt-0.5 block text-[13px] leading-[18px] text-ink-3">{subtitle}</span> : null}
          {children}
        </span>
        {value !== undefined && value !== null ? <span className="shrink-0 text-right text-[15px] font-semibold tabular-nums text-ink">{value}</span> : null}
        {chevron || href ? <Icon name="chevronRight" size={16} className="shrink-0 text-ink-4" /> : null}
      </span>
    </>
  );
  const cls = cn(
    "group/row relative flex w-full items-center gap-3 px-4 text-left transition-colors duration-150",
    "[&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line-soft",
    icon ? "[&:not(:last-child)]:after:left-[60px]" : "[&:not(:last-child)]:after:left-4",
    (href || onClick) && "hover:bg-surface-2 active:bg-surface-3 active:duration-0",
    className,
  );
  if (href) {
    return external ? (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
        {body}
      </a>
    ) : (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

/** Key/value line for bills and specs inside a card. */
export function Line({ label, value, tone, strong, className }: { label: ReactNode; value: ReactNode; tone?: "ok" | "muted" | "bad"; strong?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-1.5", strong && "text-[17px] font-semibold", className)}>
      <span className={strong ? "text-ink" : "text-[15px] text-ink-2"}>{label}</span>
      <span className={cn("tabular-nums", tone === "ok" && "text-[15px] font-semibold text-ok", tone === "muted" && "text-[15px] text-ink-3", tone === "bad" && "text-bad", !tone && !strong && "text-[15px] font-semibold text-ink", strong && !tone && "font-display text-[20px] font-bold")}>
        {value}
      </span>
    </div>
  );
}

/* ---------- Titles ---------- */

export function LargeTitle({ title, meta, action, className, as: As = "h1" }: { title: ReactNode; meta?: ReactNode; action?: ReactNode; className?: string; as?: "h1" | "h2" }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-1", className)}>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
        <As className="text-[30px] font-bold leading-[36px] tracking-[-0.012em] text-ink sm:text-[34px] sm:leading-[40px] lg:text-[40px] lg:leading-[46px]">{title}</As>
        {meta ? <span className="text-[15px] font-medium text-ink-3">{meta}</span> : null}
      </div>
      {action}
    </div>
  );
}

/* ---------- Badges, radios, checks ---------- */

export function Badge({ tone = "slate", children, className }: { tone?: "ok" | "bad" | "warn" | "info" | "slate" | "brand"; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center whitespace-nowrap rounded-xs px-2 text-[12px] font-semibold",
        tone === "ok" && "bg-ok-ground text-ok",
        tone === "bad" && "bg-bad-ground text-bad",
        tone === "warn" && "bg-warn-ground text-warn",
        tone === "info" && "bg-info-ground text-info",
        tone === "slate" && "bg-surface-3 text-ink-2",
        tone === "brand" && "bg-brand-tint text-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** iOS radio: 22px circle, brand fill with an ink check when on. */
export function RadioMark({ on, disabled }: { on: boolean; disabled?: boolean }) {
  return (
    <span
      className={cn(
        "grid h-[22px] w-[22px] shrink-0 place-items-center circle border-[1.5px] transition-[background-color,border-color] duration-150",
        on ? "border-brand bg-brand text-ink" : "border-line-strong bg-surface",
        disabled && "opacity-50",
      )}
      aria-hidden
    >
      {on ? <Icon name="check" size={14} strokeWidth={2.75} className={s.pop} /> : null}
    </span>
  );
}

export const CheckMark = RadioMark;

/* ---------- Empty state (§10.17) ---------- */

export function EmptyState({ title, body, action, icon, art, className }: { title: string; body?: ReactNode; action?: ReactNode; icon?: ReactNode; art?: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto flex max-w-[440px] flex-col items-center px-6 py-14 text-center", className)}>
      {art ?? (icon ? <div className="mb-5 grid h-20 w-20 place-items-center circle bg-surface-3 text-ink-3">{icon}</div> : null)}
      <h2 className="text-[22px] font-bold leading-[28px] tracking-[-0.004em] text-ink sm:text-[24px] sm:leading-[30px]">{title}</h2>
      {body ? <p className="mt-2 text-[15px] leading-[22px] text-ink-2">{body}</p> : null}
      {action ? <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:[&>*]:min-w-[200px]">{action}</div> : null}
    </div>
  );
}

/* ---------- Skeleton (§10.16) ---------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

/* ---------- Success tick (Lottie GreenTick fallback, §11.5) ---------- */

export function SuccessTick({ size = 96, tone = "ok" }: { size?: number; tone?: "ok" | "warn" }) {
  const fill = tone === "ok" ? "var(--color-ok)" : "var(--color-warn)";
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }} aria-hidden>
      <span className={cn("absolute inset-0 circle", s.tickHalo)} style={{ background: tone === "ok" ? "var(--color-ok-ground)" : "var(--color-warn-ground)" }} />
      <svg viewBox="0 0 96 96" width={size} height={size} className="relative">
        <circle cx="48" cy="48" r="44" fill={fill} className={s.tickRing} />
        {tone === "ok" ? (
          <path d="M30 49.5 42.5 62 66 36" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength={40} className={s.tickCheck} />
        ) : (
          <>
            <path d="M48 28v24" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" pathLength={40} className={s.tickCheck} />
            <circle cx="48" cy="66" r="4.5" fill="#fff" className={s.tickRing} />
          </>
        )}
      </svg>
    </span>
  );
}

export { s as kitStyles };
