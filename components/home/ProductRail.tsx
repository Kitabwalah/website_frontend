import Link from "next/link";
import type { ProductCard as P } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { RailScroller } from "./Rail";

export function SeeAll({ href, label = "See all" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-0.5 pb-1 text-[15px] font-semibold text-link hover:underline">
      {label}
      <Icon name="chevronRight" size={16} strokeWidth={2.2} />
    </Link>
  );
}

/**
 * A titled product rail with a "See all" link. Hidden when empty. Cards sit
 * straight on the page (no box around the section, brief v3 §3.1). `bleed`
 * (home) lets the rail run to the right edge; put it outside a Container.
 */
export function ProductRail({ title, items, href, seeAllLabel = "See all", bleed = false }: { title: string; items: P[]; href?: string; seeAllLabel?: string; bleed?: boolean }) {
  if (!items.length) return null;
  const head = <SectionHeading title={title} action={href ? <SeeAll href={href} label={seeAllLabel} /> : undefined} />;
  return (
    <section aria-label={title} data-track-section={`home-rail-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
      {bleed ? <Container>{head}</Container> : head}
      <RailScroller label={title} bleed={bleed}>
        {items.map((p) => (
          <div role="listitem" key={p.id} className="snap-start">
            <ProductCard p={p} layout="rail" />
          </div>
        ))}
      </RailScroller>
    </section>
  );
}
