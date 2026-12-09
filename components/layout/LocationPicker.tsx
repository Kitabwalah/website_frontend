"use client";
/** Delivery location sheet ("Delivering to ..."). OWNED BY the commerce
 *  workstream. Three ways in, nothing pre-selected:
 *   - a pincode, checked with GET /delivery/serviceability/:pincode
 *   - a saved address when signed in (GET /users/addresses)
 *   - the browser location, reverse-geocoded through GET /geo/reverse
 *  The serviceability answer also carries the pricing city (`city.slug`),
 *  which the catalogue and cart send as `city=`. */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, type Serviceability } from "@/lib/location";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { Badge, Button, IconTile, RadioMark, fieldClass } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { Sheet } from "@/components/checkout/Sheet";
import { addressApi, addressName, deliveryApi, type AddressView } from "@/components/checkout/commerce";
import { currentPosition, reverseGeocode } from "@/components/checkout/AddressForm";
import { useCheckout } from "@/components/checkout/checkoutState";

export function LocationPicker() {
  const open = useLocation((s) => s.pickerOpen);
  const close = useLocation((s) => s.closePicker);
  if (!open) return null;
  return (
    <Sheet open onClose={close} title="Choose your delivery location">
      <PickerBody onDone={close} />
    </Sheet>
  );
}

function PickerBody({ onDone }: { onDone: () => void }) {
  const set = useLocation((s) => s.set);
  const currentAddressId = useLocation((s) => s.addressId);
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const setCheckout = useCheckout((s) => s.set);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState<"pin" | "geo" | number | null>(null);
  const [msg, setMsg] = useState<{ tone: "bad" | "ok"; text: string } | null>(null);

  const addresses = useQuery({ queryKey: ["addresses"], queryFn: addressApi.list, enabled: !!token });

  /** Check a pincode and store it; returns false when we do not deliver there. */
  const apply = async (pincode: string, label: string | null, addressId: number | null) => {
    const s = await deliveryApi.serviceability(pincode);
    const serviceability: Serviceability = {
      ...s,
      pincode,
      serviceable: s.deliverable,
      sameDay: s.sameDayEligible,
      cod: s.codAvailable,
      city: s.district ?? s.city?.name ?? null,
      state: s.state ?? null,
    };
    set({
      pincode,
      citySlug: s.city?.slug ?? null,
      label: label ?? `${s.district ?? s.city?.name ?? "Pincode"} ${pincode}`,
      addressId,
      serviceability,
    });
    if (!s.deliverable) {
      setMsg({ tone: "bad", text: s.message || "We do not deliver to this pincode yet." });
      return false;
    }
    return true;
  };

  const run = async (key: "pin" | "geo" | number, fn: () => Promise<boolean>) => {
    setBusy(key);
    setMsg(null);
    try {
      if (await fn()) onDone();
    } catch (e) {
      setMsg({ tone: "bad", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const pickAddress = (a: AddressView) =>
    run(a.id, async () => {
      setCheckout({ addressId: a.id });
      return apply(a.pincode, `${a.label || addressName(a) || a.city} ${a.pincode}`, a.id);
    });

  const useGeo = () =>
    run("geo", async () => {
      const pos = await currentPosition();
      const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      const p = place.components?.pincode;
      if (!p || !/^\d{6}$/.test(p)) throw new Error("Could not read a pincode for your location. Enter it instead.");
      const area = place.components.sublocality || place.components.locality || null;
      return apply(p, area ? `${area} ${p}` : null, null);
    });

  const valid = /^[1-9]\d{5}$/.test(pin);

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void run("pin", () => apply(pin, null, null));
        }}
      >
        <label htmlFor="loc-pin" className="mb-1.5 block text-[13px] font-semibold text-ink-2">
          Check delivery to a pincode
        </label>
        <div className="flex gap-2">
          <input
            id="loc-pin"
            autoFocus
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="6-digit pincode"
            className={`${fieldClass} min-w-0 flex-1 tabular-nums`}
          />
          <Button type="submit" variant="dark" disabled={!valid} loading={busy === "pin"}>
            Check
          </Button>
        </div>
      </form>

      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <button type="button" onClick={useGeo} disabled={busy !== null} className="flex w-full items-center gap-3 rounded-lg bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3 disabled:opacity-60">
        <IconTile icon="pin" tint="print" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-link">{busy === "geo" ? "Finding your location..." : "Use my current location"}</span>
          <span className="block text-[13px] text-ink-3">Your browser will ask for permission</span>
        </span>
        <Icon name="chevronRight" size={16} className="text-ink-4" />
      </button>

      {msg ? <p className={cn("rounded-sm px-3 py-2 text-[13px]", msg.tone === "bad" ? "bg-bad-ground text-bad" : "bg-ok-ground text-ok")}>{msg.text}</p> : null}

      <div>
        <h3 className="mb-2 px-1 text-[17px] font-semibold text-ink">Saved addresses</h3>
        {!token ? (
          <button type="button" onClick={() => openLogin("Log in to use your saved addresses.")} className="px-1 text-[15px] font-semibold text-link hover:underline">
            Log in to see your saved addresses
          </button>
        ) : addresses.isLoading ? (
          <div className="space-y-2">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <div className="skeleton h-14 rounded-md" />
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <div className="skeleton h-14 rounded-md" />
          </div>
        ) : addresses.data?.length ? (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <ul className="overflow-hidden rounded-lg bg-surface-2">
            {addresses.data.map((a) => (
              <li key={a.id} className="relative [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-[50px] [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line">
                <button
                  type="button"
                  onClick={() => pickAddress(a)}
                  disabled={busy !== null}
                  className={cn("w-full rounded-sm border px-3 py-2.5 text-left hover:border-ink-3 disabled:opacity-60", currentAddressId === a.id ? "border-ink" : "border-line")}
                >
                  <span className="pt-0.5"><RadioMark on={currentAddressId === a.id} /></span>
                  <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                    {a.label || addressName(a) || "Address"}
                    {a.isDefault ? <Badge tone="brand">Default</Badge> : null}
                    {busy === a.id ? <span className="text-[12px] font-normal text-ink-3">Checking...</span> : null}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[14px] text-ink-3">
                    {[a.addressLine1, a.addressLine2, a.city].filter(Boolean).join(", ")} {a.pincode}
                  </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-1 text-[14px] text-ink-3">No saved addresses yet. You can add one at checkout.</p>
        )}
      </div>
    </div>
  );
}
