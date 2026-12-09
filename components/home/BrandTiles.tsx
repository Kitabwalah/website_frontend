import Image from "next/image";
import Link from "next/link";
import type { BrandTile } from "@/lib/types";
import { cleanDashes } from "@/lib/format";
import { brandHref } from "./links";

/** Brand tiles from the admin ("Good Stuff, Great Brands" in the app). */
export function BrandTiles({ tiles }: { tiles: BrandTile[] }) {
  if (!tiles.length) return null;
  return (
    <section className="rounded-sm bg-surface p-3 sm:p-4" aria-label="Shop by brand">
      <h2 className="mb-3 text-[17px] font-extrabold leading-tight text-ink sm:text-xl">Shop by brand</h2>
      <ul /* slop-ok[scroll-snap]: horizontal product rail or gallery, standard swipe behaviour */ className="no-scrollbar -mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-4">
        {tiles.map((t) => {
          const href = brandHref(t);
          const alt = cleanDashes(t.title);
          const img = (
            <span className="relative block aspect-[498/330] overflow-hidden rounded-sm border border-line bg-surface-2">
              <Image src={t.imageUrl} alt={alt} fill sizes="(max-width: 768px) 80vw, (max-width: 1024px) 50vw, 330px" className="object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]" />
            </span>
          );
          return (
            <li key={t.id} className="w-[80%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              {href ? <Link href={href} prefetch={false} className="group block">{img}</Link> : img}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
