import type { Metadata } from "next";
import { CouponsPage } from "@/components/profile/Coupons";

export const metadata: Metadata = { title: "Coupons" };

export default function Page() {
  return <CouponsPage />;
}
