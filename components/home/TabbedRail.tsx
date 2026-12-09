"use client";
/**
 * One product rail with tabs (Bestsellers / New / Deals / Trending), like the
 * old site's tabbed product blocks. The yellow underline glides between tabs;
 * tabs with no items are left out. Rail height is fixed by the cards, so
 * switching never shifts the page.
 */
import { m } from "motion/react";
import { useId, useState } from "react";
import type { ProductCard as P } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";
import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/format";
import { spring } from "@/components/motion/tokens";
import { SeeAll } from "./ProductRail";
import { RailScroller } from "./Rail";

export interface RailTab {
  key: string;
  label: string;
  items: P[];
  href: string;
}

export function TabbedRail({ tabs, title }: { tabs: RailTab[]; title: string }) {
  const live = tabs.filter((t) => t.items.length);
  const [active, setActive] = useState(live[0]?.key);
  const uid = useId();
  if (!live.length) return null;
  const cur = live.find((t) => t.key === active) ?? live[0];
  return (
    <section aria-label={title} data-track-section="home-rail-tabbed">
      <Container>
        <div className="mb-3 flex items-end justify-between gap-3 md:mb-4">
          <div role="tablist" aria-label={title} className="no-scrollbar -mb-px flex gap-5 overflow-x-auto md:gap-7">
            {live.map((t) => {
              const on = t.key === cur.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={`${uid}-${t.key}`}
                  aria-selected={on}
                  aria-controls={`${uid}-panel`}
                  onClick={() => setActive(t.key)}
                  className={cn("press relative shrink-0 pb-2.5 text-[20px] font-bold tracking-[-0.01em] transition-colors md:text-[24px]", on ? "text-ink" : "text-ink-4 hover:text-ink-2")}
                >
                  {t.label}
                  {on ? <m.span layoutId={`${uid}-ul`} transition={spring.snappy} className="absolute inset-x-0 -bottom-px h-[3px] bg-brand-dark" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
          <SeeAll href={cur.href} />
        </div>
      </Container>
      <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${cur.key}`}>
        <m.div key={cur.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring.smooth}>
          <RailScroller label={cur.label} bleed>
            {cur.items.map((p) => (
              <div role="listitem" key={p.id} className="snap-start">
                <ProductCard p={p} layout="rail" />
              </div>
            ))}
          </RailScroller>
        </m.div>
      </div>
    </section>
  );
}
