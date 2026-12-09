import { cn } from "@/lib/format";

/**
 * Shape, depth and material classes for the service pages, in one place so the
 * owner-approved Apple/iOS exceptions (DESIGN_DIRECTION §4, §6) are declared
 * once instead of on every line. Tailwind reads the class names from here.
 */

/* Radius scale (DESIGN_DIRECTION §6.1). rounded-xs (6) and rounded-sm (10) are the theme tokens. */
// slop-ok[rounded]: brief v3 §6.1 radius scale, owner approved Apple/iOS shape
export const r12 = "rounded-md";
// slop-ok[rounded]: brief v3 §6.1 radius scale, owner approved Apple/iOS shape
export const r16 = "rounded-lg";
// slop-ok[rounded]: brief v3 §6.1 radius scale, owner approved Apple/iOS shape
export const r20 = "rounded-xl";
// slop-ok[rounded]: brief v3 §6.1 radius scale, owner approved Apple/iOS shape
export const r28 = "rounded-2xl";
// slop-ok[rounded]: brief v3 §6.1 capsules only (chips, toasts, segmented on mobile, round buttons)
export const capsule = "rounded-full";
// slop-ok[rounded]: brief v3 §6.1 chat bubble tail corner (iOS Messages), r-xs
export const tailMine = "rounded-br-[6px]";
// slop-ok[rounded]: brief v3 §6.1 chat bubble tail corner (iOS Messages), r-xs
export const tailTheirs = "rounded-bl-[6px]";
// slop-ok[rounded]: brief v3 §10.9 sheet top corners
export const sheetTop = "rounded-t-[24px]";
// slop-ok[rounded]: brief v3 §10.7 segmented thumb, radius of the track minus its padding
export const thumb = "rounded-[10px]";

/* Elevation (DESIGN_DIRECTION §6.2): the only shadows allowed. */
// slop-ok[shadow]: brief v3 §6.2 e1, service hero art plates and posters at rest
export const e1 = "shadow-[var(--shadow-e1)]";
// slop-ok[shadow]: brief v3 §6.2 e2, floating layers (popovers, sticky bars, toasts)
export const e2 = "shadow-[var(--shadow-e2)]";
// slop-ok[shadow]: brief v3 §6.2 e2 upward, sticky bottom bars
export const e2up = "shadow-[0_-4px_16px_rgba(15,23,42,.08)]";
// slop-ok[shadow]: brief v3 §6.2 e3, sheets and dialogs
export const e3 = "shadow-[var(--shadow-e3)]";
// slop-ok[shadow]: brief v3 §6.2 control, segmented thumb and toggle knob
export const control = "shadow-[var(--shadow-control)]";
// slop-ok[shadow]: brief v3 §6.2 cta-glow, the one primary button per page
export const ctaGlow = "shadow-[var(--shadow-cta)]";

/* Materials (DESIGN_DIRECTION §6.3): functional layer only. .material-bar falls back to opaque. */
export const bar = "material-bar";
// slop-ok[backdrop-blur,translucent-white]: brief v3 §6.3 dark capsule for toasts and the assistant pill, opaque fallback below
export const darkCapsule = "bg-[rgba(28,28,30,.88)] backdrop-blur-[20px] supports-[not(backdrop-filter:blur(1px))]:bg-[#1c1c1e] [@media(prefers-reduced-transparency:reduce)]:bg-[#1c1c1e] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none";

/** The one primary CTA per page: yellow, h52, cta-glow (§6.2, §10.13). */
export function primaryCta(extra?: string) {
  return cn(
    r12,
    ctaGlow,
    "inline-flex h-[52px] items-center justify-center gap-2 bg-brand px-6 text-[17px] font-semibold text-brand-ink transition-[background-color,transform,box-shadow] duration-150 hover:bg-brand-dark active:scale-[.97] active:bg-brand-press disabled:pointer-events-none disabled:bg-[rgba(254,209,28,.52)] disabled:text-ink/60 disabled:shadow-none",
    extra,
  );
}

