import type { Metadata } from "next";
import { Suspense } from "react";
import { getCategoryTree } from "@/lib/catalog";
import { decodeEntities } from "@/lib/format";
import { SearchResults } from "@/components/listing/SearchResults";
import { Container } from "@/components/ui/primitives";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = (await searchParams).q;
  const term = (Array.isArray(q) ? q[0] : q)?.trim();
  return {
    title: term ? `Search results for "${term.slice(0, 60)}"` : "Search",
    robots: { index: false, follow: true },
    alternates: { canonical: "/search" },
  };
}

/** Search results are not indexed (noindex, follow); the results load in the
 *  browser so analytics and search history match the app. */
export default async function SearchPage() {
  const tree = await getCategoryTree();
  const categories = tree.map((c) => ({ slug: c.slug, name: decodeEntities(c.name) }));
  return (
    <Suspense fallback={<Container className="py-6"><div className="skeleton h-6 w-64" /></Container>}>
      <SearchResults categories={categories} />
    </Suspense>
  );
}
