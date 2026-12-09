import type { Metadata } from "next";
import { Referrals } from "@/components/account/Lists";

export const metadata: Metadata = { title: "Refer and earn" };

export default function Page() {
  return <Referrals />;
}
