"use client";
/** Pages through GET /catalog/products/:id/reviews after the first page,
 *  which the server already rendered. */
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Paged, Review } from "@/lib/types";
import { Button } from "@/components/checkout/kit";
import { ReviewItem } from "./ReviewItem";

const LIMIT = 10;

export function MoreReviews({ productId, firstCount, total }: { productId: number; firstCount: number; total: number }) {
  const q = useInfiniteQuery({
    queryKey: ["reviews", productId],
    enabled: false,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Paged<Review>>(`/catalog/products/${productId}/reviews`, { query: { page: pageParam, limit: LIMIT } }),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
  if (total <= firstCount) return null;
  const loaded = q.data?.pages.flatMap((p) => p.items) ?? [];
  // The first server page showed `firstCount`; skip those from page 1 of 10.
  const extra = loaded.slice(firstCount);
  const shown = firstCount + extra.length;
  return (
    <>
      {extra.length ? (
        <ul className="divide-y divide-line border-t border-line">
          {extra.map((r) => (
            <ReviewItem key={r.id} r={r} />
          ))}
        </ul>
      ) : null}
      {shown < total ? (
        <Button
          variant="secondary"
          className="mt-3"
          loading={q.isFetching}
          onClick={() => (q.data ? q.fetchNextPage() : q.refetch())}
        >
          Show more reviews ({total - shown} more)
        </Button>
      ) : null}
    </>
  );
}
