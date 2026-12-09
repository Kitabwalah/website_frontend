"use client";
/**
 * Add-to-cart flight (brief v3 §11.2 add-to-cart, APP_PARITY §2.3 "Fly to cart").
 * A 40px copy of the cover flies on a curve from the ADD button to whichever
 * cart target is visible ([data-cart-target]: the header cart on desktop, the
 * View-cart pill on phones). On landing the cart bumps. Uses the Web Animations
 * API directly so it costs no Motion features. Reduced motion: no flight, the
 * bump still fires (Motion turns its scale off for those users).
 */
import { create } from "zustand";
import { flyToCart } from "./tokens";

export const useCartFx = create<{ bump: number; land: () => void }>((set) => ({
  bump: 0,
  land: () => set((s) => ({ bump: s.bump + 1 })),
}));

function visibleTarget(): HTMLElement | null {
  // The View-cart pill wins on phones; otherwise the header cart.
  const all = [...document.querySelectorAll<HTMLElement>('[data-cart-target="pill"]'), ...document.querySelectorAll<HTMLElement>("[data-cart-target]")];
  return all.find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && getComputedStyle(el).visibility !== "hidden";
  }) ?? null;
}

let inFlight = 0;

export function launchCartFlight(from: Element | null, imageSrc?: string | null) {
  const land = useCartFx.getState().land;
  if (typeof window === "undefined" || !from) return land();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Wait a frame so a View-cart pill that just mounted can be measured.
  requestAnimationFrame(() => {
    const target = visibleTarget();
    if (reduce || !target || inFlight >= 5) return land();
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const size = 40;
    const x0 = a.left + a.width / 2 - size / 2;
    const y0 = a.top + a.height / 2 - size / 2;
    const x1 = b.left + Math.min(b.width, 48) / 2 - size / 2;
    const y1 = b.top + b.height / 2 - size / 2;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const duration = Math.round(Math.min(flyToCart.maxMs, Math.max(flyToCart.minMs, 200 + dist * 0.25)));
    // Quadratic curve with the control point above the higher end: a short arc, not a jump.
    const cx = (x0 + x1) / 2;
    const cy = Math.min(y0, y1) - Math.min(140, dist * 0.3);
    const steps = 14;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      const s = 1 - (1 - flyToCart.endScale) * t;
      frames.push({ transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: 1 - 0.4 * t, offset: t });
    }
    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    el.className = "cart-flyer";
    if (imageSrc) el.style.backgroundImage = `url("${imageSrc.replace(/"/g, "%22")}")`;
    document.body.appendChild(el);
    inFlight++;
    const [c0, c1, c2, c3] = flyToCart.ease;
    const anim = el.animate(frames, { duration, easing: `cubic-bezier(${c0}, ${c1}, ${c2}, ${c3})`, fill: "forwards" });
    const done = () => {
      inFlight--;
      el.remove();
      land();
    };
    anim.onfinish = done;
    anim.oncancel = done;
  });
}
