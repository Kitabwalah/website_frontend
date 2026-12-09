import type { Metadata } from "next";
import { Coupons } from "@/components/account/Money";

export const metadata: Metadata = { title: "Coupons" };

export default function Page() {
  return <Coupons />;
}
