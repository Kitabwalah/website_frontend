"use client";
import { asset } from "@/lib/assets";
/** Delivery location sheet ("Delivering to ..."). Nothing is pre-selected;
 *  the customer picks one of three ways:
 *   - a saved address when signed in (GET /users/addresses), listed first
 *   - the browser location, reverse-geocoded through GET /geo/reverse as the
 *     app's map picker does (only after a tap, never silently)
 *   - a pincode, checked with GET /delivery/serviceability/:pincode
 *  The serviceability answer also carries the pricing city (`city.slug`),
 *  which the catalogue and cart send as `city=`.
 *  `useDeliveryLocation` is shared with the first-visit location prompt. */
import Image from "next/image";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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

/** Browser geolocation permission, when the Permissions API can tell. */
export function useGeoPermission() {
  const [state, setState] = useState<PermissionState | "unsupported" | null>(() => (typeof navigator !== "undefined" && !("geolocation" in navigator) ? "unsupported" : null));
  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;
    let status: PermissionStatus | null = null;
    const onChange = () => status && setState(status.state);
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((s) => {
        status = s;
        setState(s.state);
        s.addEventListener("change", onChange);
      })
      .catch(() => setState("prompt"));
    return () => status?.removeEventListener("change", onChange);
  }, []);
  return state;
}

export interface ApplyResult {
  deliverable: boolean;
  message: string;
}

/** Check a pincode and store it as the delivery context; detect() asks the browser first. */
export function useDeliveryLocation() {
  const set = useLocation((s) => s.set);
  const qc = useQueryClient();

  const apply = async (pincode: string, label: string | null, addressId: number | null): Promise<ApplyResult> => {
    const s = await deliveryApi.serviceability(pincode);
    qc.setQueryData(["serviceability", pincode], s);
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
    return { deliverable: s.deliverable, message: s.deliverable ? s.message : s.message || "We do not deliver to this pincode yet." };
  };

  /** Browser location -> /geo/reverse -> pincode -> serviceability. Call only from a tap. */
  const detect = async (): Promise<ApplyResult> => {
    const pos = await currentPosition();
    const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
    const p = place.components?.pincode?.trim();
    if (!p || !/^\d{6}$/.test(p)) throw new Error("Could not read a pincode for your location. Enter it instead.");
    const area = place.components.sublocality || place.components.locality || place.components.district || null;
    return apply(p, area ? `${area} ${p}` : null, null);
  };

  return { apply, detect };
}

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
  const currentAddressId = useLocation((s) => s.addressId);
  const hasPincode = useLocation((s) => !!s.pincode);
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const setCheckout = useCheckout((s) => s.set);
  const { apply, detect } = useDeliveryLocation();
  const geo = useGeoPermission();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState<"pin" | "geo" | number | null>(null);
  const [msg, setMsg] = useState<{ tone: "bad" | "ok"; text: string } | null>(null);
  // A keyboard on open would cover the sheet on phones; desktop guests get the field focused.
  const [focusPin] = useState(() => !token && typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);

  const addresses = useQuery({ queryKey: ["addresses"], queryFn: addressApi.list, enabled: !!token });

  const run = async (key: "pin" | "geo" | number, fn: () => Promise<ApplyResult>) => {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      if (r.deliverable) onDone();
      else setMsg({ tone: "bad", text: r.message });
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

  const valid = /^[1-9]\d{5}$/.test(pin);
  const geoDenied = geo === "denied";
  const geoMissing = geo === "unsupported";

  const saved = (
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
            <li key={a.id} className="relative not-last:after:absolute not-last:after:bottom-0 not-last:after:left-[50px] not-last:after:right-0 not-last:after:h-px not-last:after:bg-line">
              <button
                type="button"
                onClick={() => pickAddress(a)}
                disabled={busy !== null}
                aria-pressed={currentAddressId === a.id}
                className="flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-surface-3 disabled:opacity-60"
              >
                <span className="pt-0.5">
                  <RadioMark on={currentAddressId === a.id} />
                </span>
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
  );

  const geoButton = geoMissing ? null : (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <button type="button" onClick={() => run("geo", detect)} disabled={busy !== null} className="flex w-full items-center gap-3 rounded-lg bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3 disabled:opacity-60">
      <IconTile icon="pin" tint="print" />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-link">{busy === "geo" ? "Finding your location..." : "Use my current location"}</span>
        <span className="block text-[13px] text-ink-3">
          {geoDenied ? "Location is blocked for this site. Allow it in your browser settings, or enter a pincode." : geo === "granted" ? "We will look up the pincode for where you are" : "Your browser will ask for permission"}
        </span>
      </span>
      <Icon name="chevronRight" size={16} className="text-ink-4" />
    </button>
  );

  const pinForm = (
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
          autoFocus={focusPin}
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
  );

  const note = msg ? <p role="alert" className={cn("rounded-sm px-3 py-2 text-[13px]", msg.tone === "bad" ? "bg-bad-ground text-bad" : "bg-ok-ground text-ok")}>{msg.text}</p> : null;

  // Signed in: saved addresses come first, as in the app's address sheet.
  if (token) {
    return (
      <div className="space-y-6">
        {saved}
        {geoButton}
        {note}
        {pinForm}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!hasPincode ? (
        <div className="relative -mx-1 aspect-[999/358] overflow-hidden">
          <Image src={asset("/illustrations/location.webp")} alt="" fill sizes="(max-width: 768px) 92vw, 480px" className="object-contain" />
        </div>
      ) : null}
      {!hasPincode ? <p className="-mt-2 px-1 text-[15px] leading-[21px] text-ink-2">Set where we deliver to see prices, delivery and same-day options for your area.</p> : null}
      {geoButton}
      {note}
      {pinForm}
      {saved}
    </div>
  );
}
