"use client";
/**
 * Delivery context. Like the app header ("Delivering to ..."): a pincode
 * (checked against /delivery/serviceability) and the city pricing slug the
 * API uses for `city=`. Nothing is pre-selected: until the customer picks,
 * both stay null and the API applies its own default pricing.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Serviceability {
  pincode: string;
  serviceable: boolean;
  sameDay?: boolean;
  cod?: unknown;
  city?: string | null;
  state?: string | null;
  [k: string]: unknown;
}

interface LocationState {
  pincode: string | null;
  citySlug: string | null;
  label: string | null; // "Muzaffarpur 842001" or a saved address label
  addressId: number | null;
  serviceability: Serviceability | null;
  pickerOpen: boolean;
  set: (p: Partial<Pick<LocationState, "pincode" | "citySlug" | "label" | "addressId" | "serviceability">>) => void;
  openPicker: () => void;
  closePicker: () => void;
}

export const useLocation = create<LocationState>()(
  persist(
    (set) => ({
      pincode: null,
      citySlug: null,
      label: null,
      addressId: null,
      serviceability: null,
      pickerOpen: false,
      set: (p) => set(p),
      openPicker: () => set({ pickerOpen: true }),
      closePicker: () => set({ pickerOpen: false }),
    }),
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    { name: "kw-location", partialize: ({ pickerOpen: _p, set: _s, openPicker: _o, closePicker: _c, ...rest }) => rest },
  ),
);
