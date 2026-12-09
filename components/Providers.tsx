"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { LoginModal } from "@/components/auth/LoginModal";
import { LocationPicker } from "@/components/layout/LocationPicker";
import { Toaster } from "@/components/ui/Toast";
import { CartSync } from "@/components/cart/CartSync";
import { MotionProvider } from "@/components/motion/MotionProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <MotionProvider>
        {children}
        <LoginModal />
        <LocationPicker />
        <CartSync />
        <Toaster />
      </MotionProvider>
    </QueryClientProvider>
  );
}
