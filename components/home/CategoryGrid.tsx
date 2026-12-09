"use client";
/**
 * "Shop by category" (brief v3 §10.6). Desktop: Apple product-nav style, one
 * scrolling row of 120px plates with paddles. Phones: a 4-column grid of 76px
 * plates. Plates without admin art get a deterministic app tint (§5.5).
 */
import Image from "next/image";
import Link from "next/link";
import { decodeEntities, cn } from "@/lib/format";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { Paddles, RAIL_INSET, RAIL_SCROLL_PAD, useRail } from "./PosterStrip";

export interface Tile {
  id: number | string;
  title: string;
  slug: string;
  imageUrl: string | null;
}

const TINTS = ["bg-tint-1", "bg-tint-2", "bg-tint-3", "bg-tint-4", "bg-tint-5", "bg-tint-6", "bg-tint-7", "bg-tint-8"];

export function tintFor(id: number | string): string {
  const n = typeof id === "number" ? id : [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return TINTS[Math.abs(n) % 8];
}

function Plate({ t }: { t: Tile }) {
  const title = decodeEntities(t.title);
  return (
    <Link href={`/product-category/${t.slug}`} prefetch={false} className="press-card group flex flex-col items-center gap-2 text-center">
      <span
        // slop-ok[rounded]: brief v3 §6.1 r-lg plates on phones, r-xl on desktop; .lift is the §6.2 hover
        className={cn("lift relative block aspect-square w-full overflow-hidden rounded-lg md:h-[120px] md:w-[120px] md:rounded-xl", tintFor(t.id))}
      >
        {t.imageUrl ? (
          <Image src={t.imageUrl} alt="" fill sizes="(max-width: 768px) 22vw, 120px" className="object-cover transition-transform duration-300 ease-[var(--ease-apple-out)] group-hover:scale-[1.05]" />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-display text-[28px] font-bold text-ink/30" aria-hidden>
            {title.charAt(0)}
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-[12px] font-medium leading-[16px] text-ink md:w-[120px] md:text-[13px] md:leading-[18px]">{title}</span>
    </Link>
  );
}

export function CategoryGrid({ tiles, title = "Shop by category" }: { tiles: Tile[]; title?: string }) {
  const { ref: railRef, atStart, atEnd, by } = useRail();
  if (!tiles.length) return null;
  return (
    <section aria-label={title}>
      <Container>
        <SectionHeading title={title} action={<Paddles onPrev={() => by(-1)} onNext={() => by(1)} atStart={atStart} atEnd={atEnd} className={atStart && atEnd ? "!hidden" : ""} />} />
        <ul className="grid grid-cols-4 gap-x-3 gap-y-4 md:hidden">
          {tiles.map((t) => (
            <li key={t.id}>
              <Plate t={t} />
            </li>
          ))}
        </ul>
      </Container>
      <div
        ref={railRef}
        // slop-ok[scroll-snap]: category row scrolls sideways on desktop (brief v3 §10.6)
        className={cn("no-scrollbar hidden snap-x gap-4 overflow-x-auto scroll-smooth pb-3 pt-1 md:flex", RAIL_INSET, RAIL_SCROLL_PAD)}
      >
        {tiles.map((t) => (
          <div key={t.id} className="w-[120px] shrink-0 snap-start">
            <Plate t={t} />
          </div>
        ))}
      </div>
    </section>
  );
}
