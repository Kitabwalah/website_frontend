"use client";
import { asset } from "@/lib/assets";
/**
 * The app's brand loader (school bag with stationery, APP_PARITY §2.2) for long
 * waits only: payment redirect, "placing your order". Normal loading uses
 * skeletons. Follows the app's breather policy: hidden for the first 100 ms,
 * so fast answers never flash it.
 */
import { useEffect, useState } from "react";
import { Lottie } from "./Lottie";
import { cn } from "@/lib/format";

export function KwLoader({ message, size = 220, className }: { message?: string; size?: number; className?: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 100);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center transition-opacity duration-150", shown ? "opacity-100" : "opacity-0", className)}>
      <Lottie src={asset("/illustrations/lottie/loading.json")} loop className="aspect-[300/223]" style={{ width: size }} label="Loading" />
      {message ? <p className="mt-3.5 text-[14px] font-medium text-ink-2">{message}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}
