import Link from "next/link";
import { decodeEntities } from "@/lib/format";

export function ChipLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  if (!links.length) return null;
  return (
    <section className="rounded-sm bg-surface p-3 sm:p-4" aria-label={title}>
      <h2 className="mb-3 text-[17px] font-extrabold leading-tight text-ink sm:text-xl">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} prefetch={false} className="inline-flex h-9 items-center rounded-sm border border-line-strong bg-surface px-3 text-[13px] font-semibold text-ink-2 hover:border-ink-3 hover:text-ink">
              {decodeEntities(l.label)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
