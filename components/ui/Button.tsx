import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { cn } from "@/lib/format";

/**
 * Buttons, brief v3 §10.13. One action colour per view: yellow with dark text.
 * "dark" is the ink "Buy now"; "secondary" is the iOS grey fill; "outline" a
 * hairline button for the second of two equal choices. Press scales to .97.
 * `glow` adds the app's yellow CTA glow: one primary button per page at most.
 */
type Variant = "primary" | "secondary" | "outline" | "ghost" | "dark" | "danger" | "link";
type Size = "sm" | "md" | "lg";

const base =
  "press inline-flex items-center justify-center gap-2 font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[var(--ease-out)] disabled:pointer-events-none select-none whitespace-nowrap tracking-[-0.01em]";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-brand-ink hover:bg-brand-hover active:bg-brand-press disabled:bg-[rgba(254,209,28,.52)] disabled:text-brand-ink/60",
  secondary: "bg-surface-3 text-ink hover:bg-fill disabled:opacity-50",
  outline: "border border-line bg-transparent text-ink hover:bg-surface-2 disabled:opacity-50",
  ghost: "text-ink-2 hover:bg-surface-3 hover:text-ink disabled:opacity-50",
  dark: "bg-ink text-surface hover:bg-[#2b2b2b] disabled:opacity-40",
  danger: "border border-bad/30 bg-surface text-bad hover:bg-bad-ground disabled:opacity-50",
  link: "h-auto px-0 text-link hover:underline underline-offset-2 disabled:opacity-40",
};

// slop-ok[rounded]: brief v3 §6.1, r-md for buttons h44 to 52, r-sm for small buttons
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] rounded-sm",
  // slop-ok[rounded]: brief v3 §6.1 r-md
  md: "h-11 px-4 text-[15px] rounded-md",
  // slop-ok[rounded]: brief v3 §6.1 r-md
  lg: "h-[52px] px-6 text-[17px] rounded-md",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string, glow = false) {
  return cn(
    base,
    sizes[size],
    variants[variant],
    variant === "link" && "!h-auto !px-0",
    // slop-ok[shadow]: brief v3 §6.2 cta-glow, the app's yellow CTA glow on one primary button
    glow && variant === "primary" && "shadow-[var(--shadow-cta)]",
    extra,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading,
  glow,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; glow?: boolean }) {
  return (
    <button className={buttonClass(variant, size, cn("relative", className), glow)} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <span className="absolute inset-0 grid place-items-center" aria-hidden>
          <span className="inline-block h-[18px] w-[18px] animate-spin circle border-2 border-current border-r-transparent" />
        </span>
      ) : null}
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>{children}</span>
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  glow,
  className,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; glow?: boolean }) {
  return <Link className={buttonClass(variant, size, className, glow)} {...rest} />;
}
