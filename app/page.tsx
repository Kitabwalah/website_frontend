/** Home: one GET /catalog/home call, server-rendered with ISR. Every section
 *  hides itself when the API sends nothing for it. */
import type { Metadata } from "next";
import { getHome } from "@/lib/catalog";
import { Container } from "@/components/ui/primitives";
import type { Banner, HomePayload, ProductCard } from "@/lib/types";
import { BannerCarousel } from "@/components/home/BannerCarousel";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { ProductRail } from "@/components/home/ProductRail";
import { BrandTiles } from "@/components/home/BrandTiles";
import { TimerCard, type TimerCardData } from "@/components/home/TimerCard";
import { Shortcuts } from "@/components/home/Shortcuts";
import { ChipLinks } from "@/components/home/ChipLinks";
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
  const home: HomePayload | null = await getHome().catch(() => null);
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

  return (
    <>
      <JsonLd data={[organizationLd(), websiteLd()]} />
      <h1 className="sr-only">Kitabwalah: books, school books, exam prep, stationery and printing</h1>
      <Container className="space-y-3 py-3 sm:space-y-4 sm:py-4">
        {home?.banners.top.length ? <BannerCarousel banners={home.banners.top} priority label="Top offers" /> : null}
        <CategoryGrid tiles={tiles} />
        <Shortcuts />
        {timer?.targetDate ? <TimerCard card={timer} /> : null}
        <ProductRail title="Picked for you" items={pinnedProducts} />
        <ProductRail title="Bestsellers" items={feeds?.bestSellers.items ?? []} href="/shop" />
        <ProductRail title="Today's deals" items={deals} href="/shop?sort=discount" />
        {middle.length ? <BannerCarousel banners={middle} label="More offers" /> : null}
        <ProductRail title="Trending now" items={feeds?.trending.items ?? []} href="/shop" />
        <BrandTiles tiles={home?.brandTiles ?? []} />
        <ProductRail title="New arrivals" items={feeds?.newArrivals.items ?? []} href="/shop?sort=newest" />
        <ProductRail title="Featured" items={feeds?.featured.items ?? []} href="/shop" />
        <ExamGrid exams={home?.exams ?? []} />
        <ChipLinks title="Popular categories" links={[...pinnedCats.map((c) => ({ href: `/product-category/${c.slug}`, label: c.name })), ...subcats]} />
        {!home ? <p className="rounded-sm bg-surface p-6 text-center text-ink-3">The shop could not load right now. Please refresh in a moment.</p> : null}
      </Container>
    </>
  );
}

function ExamGrid({ exams }: { exams: HomePayload["exams"] }) {
  if (!exams.length) return null;
  return <ChipLinks title="Books by exam" links={exams.map((e) => ({ href: `/exams/${e.slug}`, label: e.name }))} />;
}
