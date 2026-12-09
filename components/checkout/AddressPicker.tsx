"use client";
/** Saved addresses + add new, for cart and checkout. The address the
 *  customer marked as default (or picked in the header) is used until they
 *  choose another; with no saved address nothing is selected. */
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useLocation } from "@/lib/location";
import { cn } from "@/lib/format";
import { Badge, IconTile, RadioMark } from "./kit";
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
      <IconTile icon="pin" tint="brand" size={40} />
      <div className="min-w-0 flex-1">
        {address ? (
          <>
            <p className="text-[16px] font-semibold leading-[21px] text-ink">
              Delivering to {address.label ? `${address.label}: ` : ""}
              {addressName(address)}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[14px] leading-[19px] text-ink-3">{addressOneLine(address)}</p>
          </>
        ) : (
          <p className="pt-2 text-[15px] font-semibold text-ink">Add a delivery address to see delivery charges</p>
        )}
      </div>
      <button type="button" onClick={onChange} className="hit-44 shrink-0 pt-2 text-[15px] font-semibold text-link hover:underline">
        {address ? "Change" : "Add address"}
      </button>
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
        <div className="space-y-3">
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center gap-3 rounded-lg bg-surface-2 px-4 py-3.5 text-left text-[16px] font-semibold text-link transition-colors hover:bg-surface-3">
            <span className="grid h-8 w-8 place-items-center circle bg-surface text-link"><Icon name="plus" size={18} strokeWidth={2.25} /></span>
            Add a new address
          </button>
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <div role="radiogroup" aria-label="Saved addresses" className="overflow-hidden rounded-lg bg-surface-2">
            {addresses.map((a) => {
              const on = selectedId === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => choose(a)}
                  className={cn("relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-3 [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-[50px] [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line", on && "bg-brand-tint-2")}
                >
                  <span className="pt-0.5"><RadioMark on={on} /></span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-ink">
                      {addressName(a) || "Address"}
                      {a.label ? <Badge>{a.label}</Badge> : null}
                      {a.isDefault ? <Badge tone="brand">Default</Badge> : null}
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-[19px] text-ink-3">{addressOneLine(a)}</span>
                    {a.phone ? <span className="block text-[14px] text-ink-3">Phone {a.phone}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Sheet>
  );
}
