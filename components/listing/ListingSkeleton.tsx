import { Container } from "@/components/ui/primitives";
import { ProductCardSkeleton } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/checkout/kit";

/** Layout-matched skeleton for listing routes while the server renders (§10.16). */
export function ListingSkeleton({ hero = false }: { hero?: boolean }) {
  return (
    <Container className="pb-12 pt-3 lg:pt-4" aria-busy="true">
      <Skeleton className="mb-4 h-4 w-40 rounded-xs" />
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <Skeleton className="h-10 w-72 max-w-full rounded-md" />
      {hero ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <Skeleton className="aspect-[2/1] rounded-2xl lg:col-span-7" />
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <Skeleton className="hidden rounded-2xl sm:block lg:col-span-5" />
        </div>
      ) : null}
      <div className="mt-6 flex gap-6">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <Skeleton className="hidden h-[560px] w-[264px] shrink-0 rounded-lg lg:block" />
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex items-center justify-between">
            <Skeleton className="h-4 w-40 rounded-xs" />
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="hidden h-9 w-[560px] rounded-md lg:block" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </Container>
  );
}
