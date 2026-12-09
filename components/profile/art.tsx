import { asset } from "@/lib/assets";
/**
 * Account artwork. Raster art is the app's own (public/illustrations/**);
 * the small SVGs are drawn in the same flat style as components/services/art
 * (brand yellow, ink, soft tints) for pages the app draws with icons only.
 */
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { Mascot } from "@/components/assistant/Mascot";
import s from "./profile.module.css";

/* slop-ok[neon-hex]: brand yellow in the illustrations */
const Y = "#FED11C";
const INK = "#2B2118";

export function WalletArt({ className }: { className?: string }) {
  return (
    <svg width="168" height="128" viewBox="0 0 168 128" fill="none" aria-hidden className={className}>
      <ellipse cx="84" cy="120" rx="60" ry="6" fill={INK} opacity=".1" />
      <rect x="40" y="14" width="78" height="50" rx="8" transform="rotate(-10 40 14)" fill="#FFFFFF" />
      <rect x="46" y="24" width="40" height="6" rx="3" transform="rotate(-10 46 24)" fill="#F1E3B3" />
      <rect x="24" y="36" width="116" height="78" rx="14" fill={INK} />
      <rect x="24" y="36" width="116" height="20" rx="10" fill="#3A2C20" />
      <rect x="106" y="62" width="44" height="30" rx="10" fill={Y} />
      <circle cx="120" cy="77" r="5" fill={INK} />
      <path d="M44 74h28M44 86h18" stroke={Y} strokeWidth="5" strokeLinecap="round" />
      <circle cx="146" cy="30" r="12" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
      <path d="M142 26h8M142 30h8M146 30l-4 6" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CouponArt({ className }: { className?: string }) {
  return (
    <svg width="168" height="128" viewBox="0 0 168 128" fill="none" aria-hidden className={className}>
      <ellipse cx="84" cy="120" rx="62" ry="6" fill={INK} opacity=".1" />
      <g transform="rotate(-8 84 64)">
        <path d="M24 34a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v14a10 10 0 0 0 0 20v14a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V68a10 10 0 0 0 0-20V34Z" fill={Y} />
        <path d="M100 30v60" stroke={INK} strokeWidth="2" strokeDasharray="5 5" opacity=".5" />
        <circle cx="52" cy="48" r="7" stroke={INK} strokeWidth="4" />
        <circle cx="76" cy="72" r="7" stroke={INK} strokeWidth="4" />
        <path d="M78 44 50 76" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <rect x="110" y="48" width="22" height="6" rx="3" fill={INK} opacity=".7" />
        <rect x="110" y="62" width="16" height="6" rx="3" fill={INK} opacity=".4" />
      </g>
    </svg>
  );
}

export function BellArt({ className }: { className?: string }) {
  return (
    <svg width="150" height="128" viewBox="0 0 150 128" fill="none" aria-hidden className={className}>
      <ellipse cx="75" cy="120" rx="50" ry="6" fill={INK} opacity=".1" />
      <path d="M75 18c-20 0-34 15-34 36v22l-10 14h88l-10-14V54c0-21-14-36-34-36Z" fill={Y} />
      <path d="M62 96a13 13 0 0 0 26 0" fill={INK} />
      <rect x="69" y="8" width="12" height="12" rx="6" fill={INK} />
      <circle cx="108" cy="30" r="12" fill="#D92D20" />
      <path d="M108 24v8M108 36v.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M50 46c2-9 8-15 16-18" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

export function ReceiptArt({ className }: { className?: string }) {
  return (
    <svg width="150" height="128" viewBox="0 0 150 128" fill="none" aria-hidden className={className}>
      <ellipse cx="75" cy="120" rx="50" ry="6" fill={INK} opacity=".1" />
      <path d="M42 12h66v100l-8-6-8 6-9-6-8 6-8-6-9 6-8-6-8 6V12Z" fill="#FFFFFF" />
      <rect x="52" y="26" width="46" height="8" rx="4" fill={Y} />
      <path d="M52 48h46M52 60h34M52 72h40" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
      <path d="M52 88h20" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M86 88h12" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function ShieldArt({ className }: { className?: string }) {
  return (
    <svg width="140" height="128" viewBox="0 0 140 128" fill="none" aria-hidden className={className}>
      <ellipse cx="70" cy="120" rx="46" ry="6" fill={INK} opacity=".1" />
      <path d="M70 10 108 24v32c0 28-16 48-38 58-22-10-38-30-38-58V24l38-14Z" fill="#FEECEB" />
      <path d="M70 22 98 32v24c0 20-11 35-28 43-17-8-28-23-28-43V32l28-10Z" fill="#D92D20" />
      <path d="M58 54h24M62 54v22a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V54M66 48h8" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The app's raster art, sized by height. */
export function Art({ src, w, h, height, className, priority }: { src: string; w: number; h: number; height: number; className?: string; priority?: boolean }) {
  return <Image src={src} alt="" width={w} height={h} priority={priority} className={cn("w-auto select-none", className)} style={{ height }} draggable={false} />;
}

export const ART = {
  giftHero: { src: asset("/illustrations/account/gift-hero.webp"), w: 1505, h: 959 },
  giftCard: { src: asset("/illustrations/account/gift-card.webp"), w: 1330, h: 752 },
  noGiftCards: { src: asset("/illustrations/account/no-gift-cards.png"), w: 412, h: 489 },
  emptyOrders: { src: asset("/illustrations/account/empty-orders.webp"), w: 735, h: 671 },
  wishlist: { src: asset("/illustrations/account/wishlist-hero.webp"), w: 1505, h: 959 },
  reviews: { src: asset("/illustrations/no-reviews.png"), w: 663, h: 468 },
  location: { src: asset("/illustrations/location.webp"), w: 1005, h: 358 },
  booksBox: { src: asset("/illustrations/books-box.webp"), w: 735, h: 671 },
  signUp: { src: asset("/illustrations/sign-up.webp"), w: 781, h: 490 },
  payment: { src: asset("/illustrations/payment-pending.webp"), w: 1054, h: 809 },
} as const;

/** Mascot that blinks (Mascot's own CSS) and waves every 6s; still under reduced motion. */
export function WavingMascot({ size = 88, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-block", s.wave, className)}>
      <Mascot size={size} />
    </span>
  );
}

/** Opening band of an account page: title, one line of copy, art on the right. */
export function PageBand({ title, sub, art, tone = "brand", action, children }: { title: string; sub?: ReactNode; art: ReactNode; tone?: "brand" | "print" | "used" | "request" | "ok" | "sameday" | "bad" | "white"; action?: ReactNode; children?: ReactNode }) {
  const bg = {
    brand: "bg-brand-tint",
    print: "bg-print-tint",
    used: "bg-used-tint",
    request: "bg-request-tint",
    ok: "bg-ok-ground",
    sameday: "bg-sameday-tint",
    bad: "bg-bad-ground",
    white: "bg-surface",
  }[tone];
  return (
    <section className={cn(s.band, bg)}>
      <div className="min-w-0 flex-1">
        <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.012em] text-ink sm:text-[34px] sm:leading-[40px]">{title}</h1>
        {sub ? <p className="mt-1.5 max-w-[46ch] text-[15px] leading-[21px] text-ink-2">{sub}</p> : null}
        {children}
        {action ? <div className="mt-4 flex flex-wrap gap-2">{action}</div> : null}
      </div>
      <div className="hidden shrink-0 sm:block">{art}</div>
      <div className="shrink-0 sm:hidden [&>*]:max-h-[96px] [&>*]:w-auto">{art}</div>
    </section>
  );
}
