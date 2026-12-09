import Link from "next/link";
import { decodeEntities } from "@/lib/format";
import { SectionHeading } from "@/components/ui/primitives";

/** A wrap of capsule links (brief v3 §10.2 chip style). */
export function ChipLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  if (!links.length) return null;
  return (
    <section aria-label={title}>
      <SectionHeading title={title} />
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            {/* slop-ok[rounded]: brief v3 §6.1 chips are capsules */}
            <Link href={l.href} prefetch={false} className="press inline-flex h-9 items-center rounded-full bg-surface px-4 text-[14px] font-medium text-ink-2 transition-colors hover:bg-brand-tint hover:text-ink">
              {decodeEntities(l.label)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
