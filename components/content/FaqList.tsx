import { cn } from "@/lib/format";
import { r20 } from "@/components/services/shape";
import m from "@/components/services/motion.module.css";
import type { FaqItem } from "./faq";

/**
 * iOS grouped accordion on native details/summary: keyboard and screen-reader
 * friendly with no script. The chevron turns and the answer rises in on open.
 */
export function FaqList({ items, openFirst = false, className }: { items: FaqItem[]; openFirst?: boolean; className?: string }) {
  return (
    <div className={cn(r20, "overflow-hidden bg-surface", className)}>
      {items.map((f, i) => (
        <details key={f.q} className={cn("group", m.faq)} open={openFirst && i === 0}>
          <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[17px] font-semibold leading-[22px] text-ink transition-colors hover:bg-surface-2 marker:hidden [&::-webkit-details-marker]:hidden">
            {f.q}
            <span className="circle grid h-7 w-7 shrink-0 place-items-center bg-surface-3 text-ink-2 transition-transform duration-200 group-open:rotate-180">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </summary>
          <p className={cn("max-w-[65ch] px-5 pb-5 text-[16px] leading-[25px] text-ink-2", m.faqA)}>{f.a}</p>
          {i < items.length - 1 ? <div className="mx-5 h-px bg-line-soft" aria-hidden /> : null}
        </details>
      ))}
    </div>
  );
}
