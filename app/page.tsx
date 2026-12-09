/** Home. OWNED BY the browse workstream (see docs/PLAN.md). Placeholder rail
 *  so the foundation can be built and checked. */
import { getHome } from "@/lib/catalog";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { ProductCard } from "@/components/product/ProductCard";

export const revalidate = 120;

export default async function Home() {
  const home = await getHome().catch(() => null);
  const items = home?.feeds.bestSellers.items ?? [];
  return (
    <Container className="py-6">
      <SectionHeading title="Bestsellers" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((p, i) => (
          <ProductCard key={p.id} p={p} priority={i < 6} />
        ))}
      </div>
    </Container>
  );
}
