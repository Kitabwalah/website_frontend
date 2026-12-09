import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { ListSkeleton, PageTitle } from "@/components/services/ui";
import { PrintOrders } from "@/components/services/print/PrintOrders";

export const metadata: Metadata = {
  title: "My print orders",
  robots: { index: false, follow: false },
};

export default function PrintOrdersPage() {
  return (
    <Container className="max-w-[920px] py-6">
      <PageTitle title="My print orders" action={<ButtonLink href="/print" size="sm">New print order</ButtonLink>} />
      <Suspense fallback={<ListSkeleton />}>
        <PrintOrders />
      </Suspense>
    </Container>
  );
}
