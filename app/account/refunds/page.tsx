import type { Metadata } from "next";
import { Refunds } from "@/components/account/Money";

export const metadata: Metadata = { title: "Refunds" };

export default function Page() {
  return <Refunds />;
}
