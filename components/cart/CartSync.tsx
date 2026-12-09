"use client";
/** Keeps the cart in step with the session (same flow as the app):
 *  - on login (or a reload while signed in) merge any guest lines into the
 *    server cart, then load GET /cart, which is the truth from then on;
 *  - when the pricing city changes, reload so unit prices follow it;
 *  - on logout drop the signed-in lines locally (they stay on the server). */
import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { toast } from "@/components/ui/Toast";

export function CartSync() {
  const hydrated = useHydrated();
  const authReady = useAuth((s) => s.hydrated);
  const token = useAuth((s) => s.token);
  const citySlug = useLocation((s) => s.citySlug);
  const prevToken = useRef<string | null | undefined>(undefined);
  const prevCity = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!hydrated || !authReady) return;
    const before = prevToken.current;
    prevToken.current = token;
    if (before === token) return;
    const cart = useCart.getState();
    if (token) {
      void (async () => {
        try {
          const hasGuest = cart.lines.some((l) => !l.serverItemId);
          if (hasGuest) {
            const failed = await cart.mergeGuest();
            if (failed.length === 1) toast.error(`${failed[0].title}: ${failed[0].message}`);
            else if (failed.length > 1) toast.error(`${failed.length} items could not be moved to your cart.`);
          } else {
            await cart.refresh();
          }
        } catch {
          /* the cart page shows its own error and retry */
        }
      })();
    } else if (before) {
      cart.resetLocal();
    }
  }, [hydrated, authReady, token]);

  useEffect(() => {
    if (!hydrated) return;
    const before = prevCity.current;
    prevCity.current = citySlug;
    if (before === undefined || before === citySlug) return;
    if (useAuth.getState().token) void useCart.getState().refresh().catch(() => undefined);
  }, [hydrated, citySlug]);

  return null;
}
