/** Shared pieces of the business pages. */
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { r16, r20 } from "@/components/services/shape";

export const BUSINESS_NAV = [
  { href: "/business", label: "Overview" },
  { href: "/business/schools", label: "Schools" },
  { href: "/business/enterprise", label: "Enterprises" },
  { href: "/business/sell", label: "Sell" },
  { href: "/business/advertise", label: "Advertise" },
];

export function Section({ id, title, sub, children, className }: { id?: string; title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} data-track-section={id} className={cn("mt-10 md:mt-14", className)}>
      <h2 className="text-[26px] font-bold leading-8 tracking-[-0.008em] text-ink md:text-[30px] md:leading-[36px]">{title}</h2>
      {sub ? <p className="mt-1.5 max-w-[60ch] text-[16px] leading-6 text-ink-2">{sub}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function SegmentCard({ href, title, body, art, tint }: { href: string; title: string; body: string; art: ReactNode; tint: string }) {
  return (
    <Link href={href} className={cn(r20, "press group flex flex-col bg-surface p-4 transition-colors hover:bg-surface-2")}>
      <span className={cn("grid h-[150px] place-items-center overflow-hidden", r16, tint)}>{art}</span>
      <span className="mt-4 flex items-center justify-between gap-2 text-[19px] font-semibold leading-6 text-ink">
        {title}
        <Icon name="chevronRight" size={18} className="text-ink-4" />
      </span>
      <span className="mt-1 text-[14px] leading-5 text-ink-2">{body}</span>
    </Link>
  );
}

export function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-3 md:grid-cols-3">
      {items.map((s, i) => (
        <li key={s.title} className={cn(r20, "bg-surface p-5")}>
          <span className="circle grid h-8 w-8 place-items-center bg-brand text-[15px] font-bold text-brand-ink">{i + 1}</span>
          <h3 className="mt-3 text-[18px] font-semibold leading-6 text-ink">{s.title}</h3>
          <p className="mt-1 text-[15px] leading-[22px] text-ink-2">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}
