"use client";
import { useSyncExternalStore } from "react";

/** False during SSR and the first client render, true after. Use it before
 *  showing anything read from localStorage (session, cart, location). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
