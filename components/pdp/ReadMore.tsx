"use client";
/** Description clamp (§13.3): about six lines, a fade scrim, then "Read more". */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

export function ReadMore({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > 200);
  }, []);
  return (
    <div>
      <div ref={ref} className={cn("relative overflow-hidden", !open && long && "max-h-[168px]")}>
        {children}
        {/* slop-ok[gradient]: the "Read more" fade on the PDP description, v3 §4 (c) */}
        {!open && long ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-surface to-transparent" aria-hidden /> : null}
      </div>
      {long ? (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 text-[15px] font-semibold text-link hover:underline">
          {/* slop-ok[copy-vague-cta]: brief v3 §13.3 names the Read more clamp */}
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}
