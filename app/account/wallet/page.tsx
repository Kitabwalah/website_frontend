import type { Metadata } from "next";
import { WalletPage } from "@/components/profile/WalletPage";

export const metadata: Metadata = { title: "Wallet" };

export default function Page() {
  return <WalletPage />;
}
