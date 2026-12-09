import Image from "next/image";
import Link from "next/link";
import type { Banner, ProductCard as P } from "@/lib/types";
import { decodeEntities } from "@/lib/format";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionHeading } from "@/components/ui/primitives";
import { RailScroller } from "./Rail";
import { SeeAll } from "./ProductRail";

/**
 * One category, poster first (brief v3 §13.1 item 6): the admin's 2:1 poster
 * (5 of 12 columns, r-2xl) next to a rail of that category's products (7 of
 * 12). `flip` puts the poster on the right so consecutive sections alternate.
 * `qualifier` is optional grey data from the API (sub-category names).
 */
export function CategoryShowcase({ name, href, poster, items, flip = false, qualifier }: { name: string; href: string; poster: Banner; items: P[]; flip?: boolean; qualifier?: string }) {
  if (!items.length) return null;
  const title = decodeEntities(name);
  return (
    <section aria-label={title} data-track-section={`home-category-${href.split("/").pop()}`}>
      <SectionHeading title={title} action={<SeeAll href={href} />} />
      {qualifier ? <p className="-mt-3 mb-4 text-[15px] text-ink-3">{qualifier}</p> : null}
      <div className="grid items-stretch gap-3 lg:grid-cols-12 lg:gap-5">
        <Link
          href={href}
          // slop-ok[rounded]: brief v3 §6.1 r-xl / r-2xl poster; .lift is §6.2 e1
          className={`lift group relative block overflow-hidden rounded-xl lg:col-span-5 lg:rounded-2xl ${flip ? "lg:order-2" : ""}`}
          style={{ backgroundColor: poster.colors?.sides || undefined }}
        >
          <span className="relative block aspect-[2/1] lg:aspect-auto lg:h-full lg:min-h-[300px]">
            <Image src={poster.imageUrl} alt={poster.title || title} fill sizes="(max-width: 1024px) 100vw, 520px" className="object-contain" />
          </span>
        </Link>
        <div className={`min-w-0 lg:col-span-7 ${flip ? "lg:order-1" : ""}`}>
          <RailScroller label={title}>
            {items.map((p) => (
              <div role="listitem" key={p.id} className="snap-start">
                <ProductCard p={p} layout="rail" />
              </div>
            ))}
          </RailScroller>
        </div>
      </div>
    </section>
  );
}
