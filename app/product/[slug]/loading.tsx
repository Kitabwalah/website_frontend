import { Container } from "@/components/ui/primitives";
import { Skeleton } from "@/components/checkout/kit";

export default function Loading() {
  return (
    <Container className="pb-12 pt-3" aria-busy="true">
      <Skeleton className="mb-4 h-4 w-56 rounded-xs" />
      <div className="grid gap-4 md:grid-cols-12 lg:gap-8">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <Skeleton className="aspect-square rounded-xl md:col-span-6 md:rounded-2xl" />
        <div className="space-y-4 md:col-span-6">
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <div className="rounded-lg bg-surface p-6">
            <Skeleton className="h-8 w-11/12 rounded-xs" />
            <Skeleton className="mt-2 h-8 w-2/3 rounded-xs" />
            <Skeleton className="mt-6 h-10 w-40 rounded-xs" />
            <div className="mt-6 grid grid-cols-2 gap-3">
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <Skeleton className="h-[52px] rounded-md" />
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <Skeleton className="h-[52px] rounded-md" />
            </div>
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Skeleton className="mt-6 h-40 rounded-lg" />
          </div>
        </div>
      </div>
    </Container>
  );
}
