/** Home: one GET /catalog/home call, server-rendered with ISR. Every section
 *  hides itself when the API sends nothing for it. */
import type { Metadata } from "next";
import { getCategoryPosters, getCategoryTree, getHome, listProducts } from "@/lib/catalog";
import { PosterStrip } from "@/components/home/PosterStrip";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { Container } from "@/components/ui/primitives";
import type { Banner, HomePayload, ProductCard } from "@/lib/types";
import { BannerCarousel } from "@/components/home/BannerCarousel";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { ProductRail } from "@/components/home/ProductRail";
import { BrandTiles } from "@/components/home/BrandTiles";
import { TimerCard, type TimerCardData } from "@/components/home/TimerCard";
import { Shortcuts } from "@/components/home/Shortcuts";
import { ChipLinks } from "@/components/home/ChipLinks";
import { AppBlock } from "@/components/home/AppBlock";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationLd, pageMetadata, websiteLd } from "@/lib/seo";
import { decodeEntities } from "@/lib/format";

export const revalidate = 120;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Kitabwalah: Buy books, school books, stationery and printing online",
    description:
      "Order new and used books, NCERT and school books, exam prep, college books and stationery from Kitabwalah. Same-day delivery in Muzaffarpur and Patna, printing on demand.",
    path: "/",
  }),
  title: { absolute: "Kitabwalah: Buy books, school books, stationery and printing online" },
};

interface Pin {
  position: number;
  type: "product" | "banner" | "category";
  product?: ProductCard;
  banner?: Banner;
  category?: { id: number; name: string; slug: string };
}

export default async function Home() {
  const [home, tree] = await Promise.all([getHome().catch(() => null) as Promise<HomePayload | null>, getCategoryTree()]);
  const catPosters = await getCategoryPosters(tree);
  // Products for each poster-led category section, fetched in parallel.
  const showcases = (
    await Promise.all(
      catPosters.map(async ({ cat, poster }) => {
        const r = await listProducts({ categorySlug: cat.slug, limit: 12, inStock: true }).catch(() => null);
        return { cat, poster, items: r?.items ?? [] };
      }),
    )
  ).filter((s) => s.items.length >= 3);
  const feeds = home?.feeds;
  const pins = ((home?.pins as { pins?: Pin[] } | undefined)?.pins ?? []).slice().sort((a, b) => a.position - b.position);
  const pinnedProducts = pins.flatMap((p) => (p.type === "product" && p.product ? [p.product] : []));
  const pinnedBanners = pins.flatMap((p) => (p.type === "banner" && p.banner ? [p.banner] : []));
  const pinnedCats = pins.flatMap((p) => (p.type === "category" && p.category ? [p.category] : []));
  const deals = home?.dealZone?.items?.length ? home.dealZone.items : feeds?.deals.items ?? [];
  const tiles = (home?.explore?.length ? home.explore : (home?.categories ?? []).map((c) => ({ id: c.id, title: c.name, slug: c.slug, imageUrl: c.imageUrl }))).map((t) => ({ ...t, title: decodeEntities(t.title) }));
  const subcats = (home?.categories ?? []).flatMap((c) => (c.children ?? []).map((ch) => ({ href: `/product-category/${c.slug}/${ch.slug}`, label: ch.name })));
  const timer = home?.timerCard as TimerCardData | null | undefined;
  const middle = [...(home?.banners.middle ?? []), ...pinnedBanners];

  const showcase = (list: typeof showcases) =>
    list.length ? (
      <Container className="space-y-10 md:space-y-14">
        {list.map((s, i) => (
          <CategoryShowcase key={s.cat.id} name={s.cat.name} href={`/product-category/${s.cat.slug}`} poster={s.poster} items={s.items} flip={i % 2 === 1} />
        ))}
      </Container>
    ) : null;

  return (
    <>
      <JsonLd data={[organizationLd(), websiteLd()]} />
      <h1 className="sr-only">Kitabwalah: books, school books, exam prep, stationery and printing</h1>
      {/* The app's yellow wash behind the header and hero (brief v3 §5.8, §10.1). */}
      <div aria-hidden className="home-wash pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]" />
      <div className="space-y-10 pb-6 pt-4 md:space-y-14 md:pt-8">
        <PosterStrip posters={[...(home?.banners.top ?? []), ...catPosters.map((c) => ({ ...c.poster, resolvedSlug: c.poster.resolvedSlug || c.cat.slug }))]} label="Top offers" />
        <Container className="!mt-6 md:!mt-8">
          <Shortcuts />
        </Container>
        <CategoryGrid tiles={tiles} />
        {timer?.targetDate ? (
          <Container>
            <TimerCard card={timer} />
          </Container>
        ) : null}
        <ProductRail bleed title="Picked for you" items={pinnedProducts} />
        <ProductRail bleed title="Bestsellers" items={feeds?.bestSellers.items ?? []} href="/shop" />
        {showcase(showcases.slice(0, 3))}
        <ProductRail bleed title="Today's deals" items={deals} href="/shop?sort=discount" />
        {middle.length ? (
          <Container>
            <BannerCarousel banners={middle} label="More offers" />
          </Container>
        ) : null}
        {showcase(showcases.slice(3, 6))}
        {home?.brandTiles?.length ? (
          <Container>
            <BrandTiles tiles={home.brandTiles} />
          </Container>
        ) : null}
        <ProductRail bleed title="Trending now" items={feeds?.trending.items ?? []} href="/shop" />
        {showcase(showcases.slice(6, 9))}
        <ProductRail bleed title="New arrivals" items={feeds?.newArrivals.items ?? []} href="/shop?sort=newest" />
        {showcase(showcases.slice(9))}
        <ProductRail bleed title="Featured" items={feeds?.featured.items ?? []} href="/shop" />
        <Container className="space-y-10 md:space-y-14">
          <AppBlock />
          <ExamGrid exams={home?.exams ?? []} />
          <ChipLinks title="Popular categories" links={[...pinnedCats.map((c) => ({ href: `/product-category/${c.slug}`, label: c.name })), ...subcats]} />
          {/* slop-ok[rounded]: brief v3 §6.1 r-lg card */}
          {!home ? <p className="rounded-lg bg-surface p-6 text-center text-ink-2">The shop could not load right now. Please refresh in a moment.</p> : null}
        </Container>
      </div>
    </>
  );
}

function ExamGrid({ exams }: { exams: HomePayload["exams"] }) {
  if (!exams.length) return null;
  return <ChipLinks title="Books by exam" links={exams.map((e) => ({ href: `/exams/${e.slug}`, label: e.name }))} />;
}
