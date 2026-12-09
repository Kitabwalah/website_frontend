"use client";
/**
 * Bottom sheet (brief v3 §10.9). Phones: slides up from the bottom with a
 * grabber, top corners 24, drag down (or flick) to dismiss. From 768px: the
 * same content as a centred dialog (r-2xl) that scales in. One sheet at a
 * time, focus trapped, Esc closes, focus returns to the trigger.
 */
import { AnimatePresence, m, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { cn } from "@/lib/format";
import { ease, spring } from "@/components/motion/tokens";

function useIsDesktop() {
  const [d, setD] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setD(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return d;
}

export function Sheet({ open, onClose, title, children, footer, size = "medium", className }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: "medium" | "large"; className?: string }) {
  const desktop = useIsDesktop();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panel.current) return;
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])"));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      back?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6">
          <m.div className="absolute inset-0 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} aria-hidden />
          <m.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={desktop ? { opacity: 0, scale: 0.96 } : { y: "100%" }}
            animate={desktop ? { opacity: 1, scale: 1, transition: spring.smooth } : { y: 0, transition: spring.sheet }}
            exit={desktop ? { opacity: 0, scale: 0.98, transition: { duration: 0.16, ease: ease.in } } : { y: "100%", transition: { duration: 0.22, ease: ease.in } }}
            drag={desktop ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.9 }}
            onDragEnd={(_, info) => {
              const h = panel.current?.offsetHeight ?? 400;
              if (info.offset.y > h * 0.3 || info.velocity.y > 500) onClose();
            }}
            className={cn(
              // slop-ok[rounded,shadow]: brief v3 §6.1 r-sheet 24 top corners on phones, r-2xl dialog on desktop; §6.2 e3 overlay
              "relative flex w-full flex-col overflow-hidden rounded-t-[24px] bg-surface pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-e3)] md:max-w-[560px] md:rounded-2xl md:pb-0",
              size === "large" ? "max-h-[92dvh] md:max-h-[85dvh]" : "max-h-[60dvh] md:max-h-[85dvh]",
              className,
            )}
          >
            <div className="touch-none md:touch-auto" onPointerDown={(e) => !desktop && drag.start(e)}>
              <div className="mx-auto mt-1.5 h-[5px] w-9 circle bg-line-strong md:hidden" aria-hidden />
              <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-3 md:pt-5">
                <h2 className="text-[20px] font-semibold leading-tight text-ink">{title}</h2>
                <button type="button" onClick={onClose} aria-label="Close" className="press grid h-8 w-8 place-items-center circle bg-surface-3 text-ink-2 hover:bg-fill">
                  <Icon name="close" size={16} strokeWidth={2.2} />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
            {footer ? <div className="material-bar border-t border-ink/[0.08] px-5 py-3">{footer}</div> : null}
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
