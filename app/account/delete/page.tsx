import type { Metadata } from "next";
import { DeleteAccount } from "@/components/account/Lists";

export const metadata: Metadata = { title: "Delete account" };

export default function Page() {
  return <DeleteAccount />;
}
