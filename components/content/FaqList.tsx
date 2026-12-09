import type { FaqItem } from "./faq";

/** Accordion on native details/summary: keyboard and screen-reader friendly with no script. */
export function FaqList({ items, openFirst = false }: { items: FaqItem[]; openFirst?: boolean }) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line bg-surface">
      {items.map((f, i) => (
        <details key={f.q} className="group" open={openFirst && i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-[15px] font-semibold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
            {f.q}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" aria-hidden className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <p className="px-4 pb-4 text-[14px] leading-relaxed text-ink-2">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
