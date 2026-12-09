import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetail } from "@/components/account/OrderDetail";
import { ListSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Order details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<ListSkeleton rows={4} />}>
      <OrderDetail id={id} />
    </Suspense>
  );
}
