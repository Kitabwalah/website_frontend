"use client";
/** Saved addresses + add new, for cart and checkout. The address the
 *  customer marked as default (or picked in the header) is used until they
 *  choose another; with no saved address nothing is selected. */
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useLocation } from "@/lib/location";
import { cn } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { addressApi, addressName, addressOneLine, deliveryApi, type AddressView } from "./commerce";
import { useCheckout } from "./checkoutState";
import { AddressForm } from "./AddressForm";
import { Sheet } from "./Sheet";

export function useAddresses() {
  const token = useAuth((s) => s.token);
  return useQuery({ queryKey: ["addresses"], queryFn: addressApi.list, enabled: !!token });
}

/** Keeps useCheckout.addressId pointing at a real saved address and the header location in step with it. */
export function useSelectedAddress(): { address: AddressView | null; addresses: AddressView[]; loading: boolean } {
  const q = useAddresses();
  const addressId = useCheckout((s) => s.addressId);
  const setCheckout = useCheckout((s) => s.set);
  const locAddressId = useLocation((s) => s.addressId);
  const list = q.data ?? [];
  const address = list.find((a) => a.id === addressId) ?? null;

  useEffect(() => {
    if (!q.data) return;
    if (addressId && q.data.some((a) => a.id === addressId)) return;
    const pick = q.data.find((a) => a.id === locAddressId) ?? q.data.find((a) => a.isDefault) ?? null;
    setCheckout({ addressId: pick?.id ?? null });
  }, [q.data, addressId, locAddressId, setCheckout]);

  return { address, addresses: list, loading: q.isLoading };
}

/** Point the header's "Delivering to" at the chosen address (pricing city included). */
export async function syncLocationTo(a: AddressView) {
  const loc = useLocation.getState();
  if (loc.addressId === a.id && loc.pincode === a.pincode) return;
  try {
    const s = await deliveryApi.serviceability(a.pincode);
    loc.set({
      pincode: a.pincode,
      addressId: a.id,
      citySlug: s.city?.slug ?? null,
      label: `${a.label || addressName(a) || a.city} ${a.pincode}`,
      serviceability: { ...s, pincode: a.pincode, serviceable: s.deliverable, sameDay: s.sameDayEligible, cod: s.codAvailable, city: s.district ?? s.city?.name ?? null, state: s.state ?? null },
    });
  } catch {
    loc.set({ pincode: a.pincode, addressId: a.id, label: `${a.label || a.city} ${a.pincode}` });
  }
}

export function AddressSummary({ address, onChange }: { address: AddressView | null; onChange: () => void }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-ink-2" />
      <div className="min-w-0 flex-1">
        {address ? (
          <>
            <p className="text-[14px] font-bold text-ink">
              Delivering to {address.label ? `${address.label}: ` : ""}
              {addressName(address)}
            </p>
            <p className="line-clamp-2 text-[13px] text-ink-3">{addressOneLine(address)}</p>
          </>
        ) : (
          <p className="text-[14px] font-semibold text-ink-2">Add a delivery address to see delivery charges</p>
        )}
      </div>
      <Button size="sm" variant="secondary" onClick={onChange}>
        {address ? "Change" : "Add address"}
      </Button>
    </div>
  );
}

export function AddressChooser({ open, onClose, addresses, selectedId, startWithForm = false }: { open: boolean; onClose: () => void; addresses: AddressView[]; selectedId: number | null; startWithForm?: boolean }) {
  const setCheckout = useCheckout((s) => s.set);
  const qc = useQueryClient();
  const [adding, setAdding] = useState(startWithForm || addresses.length === 0);

  const choose = (a: AddressView) => {
    setCheckout({ addressId: a.id });
    void syncLocationTo(a);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={adding ? "Add a new address" : "Select delivery address"} wide={adding}>
      {adding ? (
        <AddressForm
          submitLabel="Save and deliver here"
          onCancel={addresses.length ? () => setAdding(false) : undefined}
          onSaved={(a) => {
            void qc.invalidateQueries({ queryKey: ["addresses"] });
            setAdding(false);
            choose(a);
          }}
        />
      ) : (
        <div className="space-y-2">
          {addresses.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => choose(a)}
              className={cn("flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left hover:border-ink-3", selectedId === a.id ? "border-ink" : "border-line")}
            >
              <span className={cn("mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2", selectedId === a.id ? "border-ink" : "border-line-strong")} aria-hidden>
                {selectedId === a.id ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-[14px] font-bold text-ink">
                  {addressName(a) || "Address"}
                  {a.label ? <span className="rounded-sm bg-surface-2 px-1.5 text-[11px] font-semibold text-ink-3">{a.label}</span> : null}
                </span>
                <span className="block text-[13px] text-ink-3">{addressOneLine(a)}</span>
                {a.phone ? <span className="block text-[13px] text-ink-3">Phone {a.phone}</span> : null}
              </span>
            </button>
          ))}
          <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center gap-2 rounded-md border border-dashed border-line-strong px-3 py-3 text-[14px] font-semibold text-ink-2 hover:border-ink-3">
            <Icon name="plus" size={18} /> Add a new address
          </button>
        </div>
      )}
    </Sheet>
  );
}
