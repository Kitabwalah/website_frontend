"use client";
/** Coordination between the first-visit layers (location prompt, app pop-up)
 *  so a phone never shows both at once, plus the remembered dismissals. */
import { create } from "zustand";

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Checkout, cart, print and account flows stay free of pop-ups. */
export const QUIET_PATHS = [/^\/checkout/, /^\/cart/, /^\/print/, /^\/account/, /^\/login/, /^\/order/];

export const isQuietPath = (path: string) => QUIET_PATHS.some((r) => r.test(path));

export function dismissedWithin(key: string, ms = WEEK_MS): boolean {
  try {
    const at = Number(localStorage.getItem(key) || 0);
    return at > 0 && Date.now() - at < ms;
  } catch {
    return false;
  }
}

export function rememberDismiss(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* private mode: the pop-up just comes back next visit */
  }
}

export const useFirstVisit = create<{ nudgeShown: boolean; setNudgeShown: (v: boolean) => void }>()((set) => ({
  nudgeShown: false,
  setNudgeShown: (v) => set({ nudgeShown: v }),
}));
