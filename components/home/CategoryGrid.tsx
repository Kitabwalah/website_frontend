import Image from "next/image";
import Link from "next/link";
import { decodeEntities } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";

export interface Tile {
  id: number | string;
  title: string;
  slug: string;
  imageUrl: string | null;
}

/** "Shop by category" image grid (Blinkit density). */
export function CategoryGrid({ tiles, title = "Shop by category" }: { tiles: Tile[]; title?: string }) {
  if (!tiles.length) return null;
  return (
    <section className="rounded-sm bg-surface p-3 sm:p-4" aria-label={title}>
      <h2 className="mb-3 text-[17px] font-extrabold leading-tight text-ink sm:text-xl">{title}</h2>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-12">
        {tiles.map((t) => (
          <li key={t.id}>
            <Link href={`/product-category/${t.slug}`} prefetch={false} className="group flex flex-col items-center gap-1.5 text-center">
              <span className="relative block aspect-square w-full overflow-hidden rounded-sm bg-yellow-ground">
                {t.imageUrl ? (
                  <Image src={t.imageUrl} alt="" fill sizes="(max-width: 640px) 22vw, (max-width: 1024px) 15vw, 100px" className="object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-ink-3"><Icon name="book" size={28} /></span>
                )}
              </span>
              <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-ink">{decodeEntities(t.title)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
