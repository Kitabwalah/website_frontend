import Image from "next/image";
import Link from "next/link";
import type { BrandTile } from "@/lib/types";
import { cleanDashes } from "@/lib/format";
import { SectionHeading } from "@/components/ui/primitives";
import { brandHref } from "./links";

/** Brand posters from the admin ("Good Stuff, Great Brands" in the app), Apple poster hover. */
export function BrandTiles({ tiles }: { tiles: BrandTile[] }) {
  if (!tiles.length) return null;
  return (
    <section aria-label="Shop by brand">
      <SectionHeading title="Shop by brand" />
      <ul
        // slop-ok[scroll-snap]: brand posters swipe on phones
        className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 pt-1 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4"
      >
        {tiles.map((t) => {
          const href = brandHref(t);
          const alt = cleanDashes(t.title);
          const img = (
            // slop-ok[rounded]: brief v3 §6.1 r-xl poster tiles; .lift is §6.2 e1
            <span className="lift relative block aspect-[498/330] overflow-hidden rounded-xl bg-surface">
              <Image src={t.imageUrl} alt={alt} fill sizes="(max-width: 768px) 80vw, (max-width: 1024px) 50vw, 300px" className="object-cover" />
            </span>
          );
          return (
            <li key={t.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              {href ? <Link href={href} prefetch={false} className="block">{img}</Link> : img}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
