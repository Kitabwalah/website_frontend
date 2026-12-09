"use client";
/**
 * Toasts, brief v3 §10.11: one dark capsule at a time, bottom centre, above
 * the tab bar on phones. Springs in, fades out, holds 2800 ms (paused while
 * hovered or focused). Keeps the old API: toast.ok / toast.error / toast.info;
 * toast.show adds an optional action ("View cart", "Undo").
 */
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef } from "react";
import { create } from "zustand";
import { Icon, type IconName } from "./Icon";
import { ease, ms, spring, toastHoldMs } from "@/components/motion/tokens";

type Kind = "ok" | "error" | "info";
interface ToastItem {
  id: number;
  kind: Kind;
  text: string;
  action?: { label: string; href?: string; onClick?: () => void };
}

const useToasts = create<{ item: ToastItem | null; push: (t: Omit<ToastItem, "id">) => void; drop: () => void }>((set) => ({
  item: null,
  push: (t) => set({ item: { ...t, id: Date.now() + Math.random() } }),
  drop: () => set({ item: null }),
}));

export const toast = {
  ok: (text: string) => useToasts.getState().push({ kind: "ok", text }),
  error: (text: string) => useToasts.getState().push({ kind: "error", text }),
  info: (text: string) => useToasts.getState().push({ kind: "info", text }),
  show: (t: { text: string; kind?: Kind; action?: ToastItem["action"] }) => useToasts.getState().push({ kind: t.kind ?? "ok", text: t.text, action: t.action }),
};

const ICON: Record<Kind, { name: IconName; cls: string }> = {
  ok: { name: "check", cls: "text-[#34d399]" },
  error: { name: "info", cls: "text-[#f87171]" },
  info: { name: "info", cls: "text-surface/80" },
};

export function Toaster() {
  const item = useToasts((s) => s.item);
  const drop = useToasts((s) => s.drop);
  const paused = useRef(false);

  useEffect(() => {
    if (!item) return;
    let left = toastHoldMs;
    let started = Date.now();
    let t: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      started = Date.now();
      t = setTimeout(() => (paused.current ? undefined : drop()), left);
    };
    run();
    const tick = setInterval(() => {
      if (paused.current && t) {
        clearTimeout(t);
        t = undefined;
        left = Math.max(800, left - (Date.now() - started));
      } else if (!paused.current && !t) run();
    }, 200);
    return () => {
      if (t) clearTimeout(t);
      clearInterval(tick);
    };
  }, [item, drop]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[90] flex justify-center px-4 md:bottom-6" role="status" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {item ? (
          <m.div
            key={item.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: spring.toast }}
            exit={{ opacity: 0, y: 8, transition: { duration: ms.fast, ease: ease.in } }}
            onHoverStart={() => (paused.current = true)}
            onHoverEnd={() => (paused.current = false)}
            onFocus={() => (paused.current = true)}
            onBlur={() => (paused.current = false)}
            // slop-ok[rounded,shadow]: brief v3 §10.11 toast is a capsule on the dark material, e2
            className="material-dark pointer-events-auto flex min-h-11 max-w-md items-center gap-2.5 rounded-full py-2.5 pl-4 pr-2 text-[15px] shadow-[var(--shadow-e2)]"
          >
            <Icon name={ICON[item.kind].name} size={20} strokeWidth={2.2} className={`shrink-0 ${ICON[item.kind].cls}`} />
            <span className="min-w-0 flex-1 pr-2 leading-snug">{item.text}</span>
            {item.action ? (
              item.action.href ? (
                <Link href={item.action.href} onClick={drop} className="shrink-0 px-2.5 py-1 text-[15px] font-semibold text-brand hover:underline">
                  {item.action.label}
                </Link>
              ) : (
                <button type="button" onClick={() => { item.action?.onClick?.(); drop(); }} className="shrink-0 px-2.5 py-1 text-[15px] font-semibold text-brand hover:underline">
                  {item.action.label}
                </button>
              )
            ) : (
              <button type="button" onClick={drop} aria-label="Dismiss" className="hit-44 grid h-7 w-7 shrink-0 place-items-center circle text-surface/60 hover:text-surface">
                <Icon name="close" size={14} strokeWidth={2.2} />
              </button>
            )}
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
