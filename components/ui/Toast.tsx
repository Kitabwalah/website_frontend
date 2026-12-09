"use client";
import { create } from "zustand";
import { cn } from "@/lib/format";

interface ToastItem {
  id: number;
  kind: "ok" | "error" | "info";
  text: string;
}
const useToasts = create<{ items: ToastItem[]; push: (t: Omit<ToastItem, "id">) => void; drop: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items.slice(-2), { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 2800);
  },
  drop: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

export const toast = {
  ok: (text: string) => useToasts.getState().push({ kind: "ok", text }),
  error: (text: string) => useToasts.getState().push({ kind: "error", text }),
  info: (text: string) => useToasts.getState().push({ kind: "info", text }),
};

export function Toaster() {
  const items = useToasts((s) => s.items);
  const drop = useToasts((s) => s.drop);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-6" role="status" aria-live="polite">
      {items.map((t) => (
        <button
          key={t.id}
          onClick={() => drop(t.id)}
          className={cn(
            "pointer-events-auto max-w-md rounded-sm px-4 py-2.5 text-left text-sm font-semibold",
            t.kind === "error" ? "bg-bad text-surface" : t.kind === "ok" ? "bg-ink text-surface" : "bg-ink-2 text-surface",
          )}
        >
          {t.text}
        </button>
      ))}
    </div>
  );
}
