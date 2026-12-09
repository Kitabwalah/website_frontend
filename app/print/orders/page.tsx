import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton, ServiceHero } from "@/components/services/ui";
import { primaryCta } from "@/components/services/shape";
import { PrintOrders } from "@/components/services/print/PrintOrders";

export const metadata: Metadata = {
  title: "My print orders",
  robots: { index: false, follow: false },
};

export default function PrintOrdersPage() {
  return (
    <div className="pb-12">
      <ServiceHero tone="print" compact overlap title="My print orders" intro="Status, files and invoices for everything you sent to print." actions={<Link href="/print" className={primaryCta("h-11 px-5 text-[16px] shadow-none")}>New print order</Link>} />
      <div className="relative mx-auto -mt-20 w-full max-w-[920px] px-4 md:px-6">
        <Suspense fallback={<ListSkeleton />}>
          <PrintOrders />
        </Suspense>
      </div>
    </div>
  );
}
