import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { ListSkeleton, PageTitle } from "@/components/services/ui";
import { SupportCentre } from "@/components/services/support/SupportCentre";

export const metadata: Metadata = {
  title: "Help and support",
  description: "Get help with an order, report a problem, chat with the Kitabwalah team or find quick answers.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <Container className="py-6">
      <PageTitle title="Help and support" />
      <Suspense fallback={<ListSkeleton />}>
        <SupportCentre />
      </Suspense>
    </Container>
  );
}
