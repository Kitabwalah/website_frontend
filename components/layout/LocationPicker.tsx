"use client";
/** Delivery location sheet. OWNED BY the commerce workstream: pincode check
 *  (/delivery/serviceability/:pincode), saved addresses when signed in,
 *  "use current location" (/geo), and setting citySlug for pricing. */
import { useState } from "react";
import { useLocation } from "@/lib/location";
import { api, errorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { Serviceability } from "@/lib/location";

export function LocationPicker() {
  const open = useLocation((s) => s.pickerOpen);
  const close = useLocation((s) => s.closePicker);
  const set = useLocation((s) => s.set);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!open) return null;

  const check = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const s = await api<Serviceability>(`/delivery/serviceability/${pin}`);
      set({ pincode: pin, label: `${s.city ?? "Pincode"} ${pin}`, serviceability: { ...s, pincode: pin } });
      if (s.serviceable === false) setMsg("We do not deliver to this pincode yet.");
      else close();
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/50 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Choose delivery location" className="relative w-full max-w-[440px] rounded-t-lg bg-surface p-6 sm:rounded-lg">
        <button onClick={close} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-md text-ink-3 hover:bg-surface-2" aria-label="Close">
          <Icon name="close" />
        </button>
        <h2 className="text-lg font-extrabold">Where should we deliver?</h2>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^\d{6}$/.test(pin)) void check();
          }}
        >
          <input autoFocus inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Enter pincode" aria-label="Pincode" className="h-11 flex-1 rounded-md border border-line-strong bg-transparent px-3 text-[15px] outline-none focus:border-ink-2" />
          <Button type="submit" disabled={!/^\d{6}$/.test(pin)} loading={busy}>
            Check
          </Button>
        </form>
        {msg ? <p className="mt-2 text-[13px] text-bad">{msg}</p> : null}
      </div>
    </div>
  );
}
