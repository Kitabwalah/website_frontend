"use client";
/** Add / edit a delivery address (POST|PUT /users/addresses). The pincode is
 *  checked against /delivery/serviceability, which also names the state and
 *  district so the form can fill them. "Use my location" reverse-geocodes
 *  through the API's /geo/reverse, as the app's map picker does. */
import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Input } from "./kit";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { addressApi, deliveryApi, type AddressInput, type AddressView, type ServiceabilityData } from "./commerce";

const LABELS = ["Home", "Work", "Other"];
const PIN_RE = /^[1-9]\d{5}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

interface GeoPlace {
  lat: number;
  lng: number;
  formattedAddress: string;
  title?: string;
  components: { houseNumber?: string | null; street?: string | null; sublocality?: string | null; locality?: string | null; district?: string | null; state?: string | null; pincode?: string | null };
}

export function reverseGeocode(lat: number, lng: number) {
  return api<GeoPlace>("/geo/reverse", { query: { lat, lng }, token: null });
}

export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("Location is not available in this browser."));
    navigator.geolocation.getCurrentPosition(resolve, (e) => reject(new Error(e.code === 1 ? "Location permission was denied. Allow it in your browser settings or enter a pincode." : "Could not find your location. Enter a pincode instead.")), {
      enableHighAccuracy: true,
      timeout: 10_000,
    });
  });
}

export function AddressForm({ initial, onSaved, onCancel, submitLabel = "Save address" }: { initial?: AddressView | null; onSaved: (a: AddressView) => void; onCancel?: () => void; submitLabel?: string }) {
  const user = useAuth((s) => s.user);
  const [f, setF] = useState({
    firstName: initial?.firstName ?? (initial ? "" : ((user?.firstName as string) ?? "")),
    lastName: initial?.lastName ?? (initial ? "" : ((user?.lastName as string) ?? "")),
    phone: initial?.phone ?? (initial ? "" : (user?.phone ?? "")),
    addressLine1: initial?.addressLine1 ?? "",
    addressLine2: initial?.addressLine2 ?? "",
    pincode: initial?.pincode ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "",
    label: initial?.label ?? "",
    isDefault: initial?.isDefault ?? false,
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initial?.latitude != null && initial.longitude != null ? { lat: initial.latitude, lng: initial.longitude } : null);
  const [svc, setSvc] = useState<ServiceabilityData | null>(null);
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const lastPin = useRef<string>("");

  const up = (k: keyof typeof f, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    const pin = f.pincode;
    if (!PIN_RE.test(pin) || pin === lastPin.current) return;
    lastPin.current = pin;
    let alive = true;
    deliveryApi
      .serviceability(pin)
      .then((s) => {
        if (!alive) return;
        setSvc(s);
        setPinMsg(s.deliverable ? null : s.message || "We do not deliver to this pincode yet.");
        setF((p) => ({ ...p, state: p.state || s.state || "", city: p.city || s.district || s.city?.name || "" }));
      })
      .catch((e) => alive && setPinMsg(errorMessage(e, "Could not check this pincode.")));
    return () => {
      alive = false;
    };
  }, [f.pincode]);

  const locate = async () => {
    setLocating(true);
    setFormError(null);
    try {
      const pos = await currentPosition();
      const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      const c = place.components ?? {};
      setCoords({ lat: place.lat, lng: place.lng });
      setF((p) => ({
        ...p,
        addressLine1: p.addressLine1 || [c.houseNumber, place.title && place.title !== c.locality ? place.title : null].filter(Boolean).join(", "),
        addressLine2: p.addressLine2 || [c.street, c.sublocality].filter(Boolean).join(", "),
        city: c.locality || c.district || p.city,
        state: c.state || p.state,
        pincode: c.pincode && PIN_RE.test(c.pincode) ? c.pincode : p.pincode,
      }));
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setLocating(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.firstName.trim()) e.firstName = "Enter the receiver's name";
    if (!PHONE_RE.test(f.phone)) e.phone = "Enter a 10-digit mobile number";
    if (!f.addressLine1.trim()) e.addressLine1 = "Enter house number and building";
    if (!PIN_RE.test(f.pincode)) e.pincode = "Enter a 6-digit pincode";
    if (!f.city.trim()) e.city = "Enter the city";
    if (!f.state.trim()) e.state = "Enter the state";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setFormError(null);
    const body: AddressInput = {
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim() || undefined,
      phone: f.phone,
      addressLine1: f.addressLine1.trim(),
      addressLine2: f.addressLine2.trim() || undefined,
      city: f.city.trim(),
      state: f.state.trim(),
      pincode: f.pincode,
      country: "India",
      label: f.label || undefined,
      isDefault: f.isDefault,
      ...(coords ? { latitude: coords.lat, longitude: coords.lng } : {}),
    };
    try {
      const saved = initial ? await addressApi.update(initial.id, body) : await addressApi.create(body);
      onSaved(saved);
    } catch (e) {
      setFormError(errorMessage(e, "Could not save this address."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <button type="button" onClick={locate} disabled={locating} className="flex w-full items-center gap-2 rounded-md border border-line px-3 py-2.5 text-left text-[14px] font-semibold text-ink-2 hover:border-ink-3 disabled:opacity-60">
        <Icon name="pin" size={18} />
        {locating ? "Finding your location..." : "Use my current location"}
      </button>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="First name" name="firstName" autoComplete="given-name" value={f.firstName} onChange={(e) => up("firstName", e.target.value)} error={errors.firstName} />
        <Input label="Last name (optional)" name="lastName" autoComplete="family-name" value={f.lastName} onChange={(e) => up("lastName", e.target.value)} />
      </div>
      <Input label="Mobile number" name="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={f.phone} onChange={(e) => up("phone", e.target.value.replace(/\D/g, ""))} error={errors.phone} hint="The courier calls this number" />
      <Input label="House no., building, floor" name="addressLine1" autoComplete="address-line1" value={f.addressLine1} onChange={(e) => up("addressLine1", e.target.value)} error={errors.addressLine1} />
      <Input label="Area, street, landmark (optional)" name="addressLine2" autoComplete="address-line2" value={f.addressLine2} onChange={(e) => up("addressLine2", e.target.value)} />
      <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Pincode"
          name="pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={f.pincode}
          onChange={(e) => up("pincode", e.target.value.replace(/\D/g, ""))}
          error={errors.pincode ?? pinMsg}
          hint={svc?.deliverable ? svc.message : undefined}
        />
        <Input label="City" name="city" autoComplete="address-level2" value={f.city} onChange={(e) => up("city", e.target.value)} error={errors.city} />
        <Input label="State" name="state" autoComplete="address-level1" value={f.state} onChange={(e) => up("state", e.target.value)} error={errors.state} />
      </div>
      <fieldset>
        <legend className="mb-1 text-[13px] font-semibold text-ink-2">Save as (optional)</legend>
        <div className="flex gap-2">
          {LABELS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={f.label === l}
              onClick={() => up("label", f.label === l ? "" : l)}
              className={cn("h-9 rounded-sm border px-3 text-[13px] font-semibold", f.label === l ? "border-ink bg-ink text-surface" : "border-line-strong text-ink-2 hover:border-ink-3")}
            >
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-[14px] text-ink-2">
        <input type="checkbox" checked={f.isDefault} onChange={(e) => up("isDefault", e.target.checked)} className="h-4 w-4 accent-[var(--color-ink)]" />
        Make this my default address
      </label>
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      {formError ? <p className="rounded-md bg-bad-ground px-3.5 py-2.5 text-[13px] text-bad">{formError}</p> : null}
      <div className="flex gap-2 pt-1">
        <Button type="submit" loading={busy} className="flex-1 sm:flex-none">
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
