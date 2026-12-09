import Link from "next/link";
import type { ReactNode } from "react";
import { decodeEntities } from "@/lib/format";
import { SectionHeading } from "@/components/ui/primitives";

/** A wrap of capsule links (brief v3 §10.2 chip style), with optional art on the right. */
export function ChipLinks({ title, links, art }: { title: string; links: { href: string; label: string }[]; art?: ReactNode }) {
  if (!links.length) return null;
  return (
    <section aria-label={title} className={art ? "flex items-center gap-6 lg:gap-10" : undefined}>
      <div className="min-w-0 flex-1">
        <SectionHeading title={title} action={art ? <span className="relative block h-16 w-20 shrink-0 sm:hidden">{art}</span> : undefined} />
        <ul className="flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.href}>
              {/* slop-ok[rounded]: brief v3 §6.1 chips are capsules */}
              <Link href={l.href} prefetch={false} className="press inline-flex hover:-translate-y-0.5 h-9 items-center rounded-full bg-surface px-4 text-[14px] font-medium text-ink-2 transition-colors hover:bg-brand-tint hover:text-ink">
                {decodeEntities(l.label)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {art ? <span className="relative hidden h-[150px] w-[170px] shrink-0 sm:block lg:h-[180px] lg:w-[210px]">{art}</span> : null}
    </section>
  );
}
