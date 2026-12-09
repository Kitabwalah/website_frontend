"use client";
/** First-party tracking (lib/track.ts): starts the listeners once and logs a page view on every route change. */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { startTracking, trackPageView } from "@/lib/track";

export function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    startTracking();
  }, []);
  useEffect(() => {
    // Let the new page set its <title> before logging it.
    const t = setTimeout(trackPageView, 300);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}
