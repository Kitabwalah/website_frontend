import Image from "next/image";
import Link from "next/link";
import type { Banner, ProductCard as P } from "@/lib/types";
import { decodeEntities } from "@/lib/format";
import { ProductCard } from "@/components/product/ProductCard";
import { Icon } from "@/components/ui/Icon";
import { RailScroller } from "./Rail";

/**
 * One category, poster first: the admin's category poster on the left half,
 * that category's products on the right. On phones the poster sits on top.
 * `flip` puts the poster on the right so consecutive sections alternate.
 */
export function CategoryShowcase({ name, href, poster, items, flip = false }: { name: string; href: string; poster: Banner; items: P[]; flip?: boolean }) {
  if (!items.length) return null;
  const title = decodeEntities(name);
  return (
    <section className="rounded-sm bg-surface p-3 sm:p-4" aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-[19px] font-bold leading-tight text-ink sm:text-[22px]">{title}</h2>
        <Link href={href} className="flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-ink-2 hover:underline">
          See all
          <Icon name="chevronRight" size={14} />
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-12">
        <Link href={href} className={`group relative block overflow-hidden rounded-sm md:col-span-6 ${flip ? "md:order-2" : ""}`} style={{ backgroundColor: poster.colors?.sides || undefined }}>
          <span className="relative block aspect-[2/1] md:aspect-auto md:h-full md:min-h-[300px]">
            <Image src={poster.imageUrl} alt={poster.title || title} fill sizes="(max-width: 768px) 100vw, 650px" className="object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.02]" />
          </span>
        </Link>
        <div className={`min-w-0 md:col-span-6 ${flip ? "md:order-1" : ""}`}>
          <RailScroller label={title}>
            {items.map((p) => (
              <div role="listitem" key={p.id} className="snap-start [&>article]:h-full">
                <ProductCard p={p} layout="rail" />
              </div>
            ))}
          </RailScroller>
        </div>
      </div>
    </section>
  );
}
