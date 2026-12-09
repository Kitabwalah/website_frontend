"use client";
/**
 * Bottom sheet on phones, centred dialog on desktop (DESIGN_DIRECTION §10.9).
 * Grabber + header drag to dismiss (past 30% of the height or a fast flick),
 * spring open, 220ms ease-in close, scrim fade, focus trap, Escape closes and
 * focus returns to the trigger. One sheet at a time.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import s from "./kit.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Sheet({
  open,
  onClose,
  title,
  children,
  wide = false,
  footer,
  large = false,
  leading,
  side = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  /** Sticky footer (material bar), e.g. "Show 40 results". */
  footer?: ReactNode;
  /** Large detent (92vh) on phones. */
  large?: boolean;
  /** Left header slot, e.g. a "Clear" text button. */
  leading?: ReactNode;
  /** Desktop: a right-side panel instead of a centred dialog. */
  side?: boolean;
}) {
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [entered, setEntered] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; t: number } | null>(null);
  const titleId = useId();

  const requestClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      setEntered(false);
      setDrag(0);
      onClose();
    }, 210);
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const el = panel.current;
    const first = el?.querySelector<HTMLElement>("[autofocus]") ?? el;
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
      }
      if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
        if (!items.length) return;
        const a = items[0];
        const b = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      trigger?.focus?.({ preventScroll: true });
    };
  }, [open, requestClose]);

  if (!open) return null;

  const onDown = (e: React.PointerEvent) => {
    if (window.matchMedia("(min-width: 768px)").matches) return;
    if ((e.target as HTMLElement).closest("button, a, input")) return;
    start.current = { y: e.clientY, t: performance.now() };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    setDrag(dy > 0 ? dy : dy * 0.3);
  };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const v = dy / Math.max(1, performance.now() - start.current.t);
    start.current = null;
    setDragging(false);
    const h = panel.current?.offsetHeight ?? 400;
    if (dy > h * 0.3 || v > 0.5) requestClose();
    else setDrag(0);
  };

  return (
    <div className="fixed inset-0 z-[80]">
      <div className={cn("absolute inset-0 bg-[rgba(15,23,42,.40)]", closing ? s.scrimOut : s.scrim)} onMouseDown={requestClose} aria-hidden />
      <div className={cn("pointer-events-none absolute inset-0 flex items-end justify-center md:p-6", side ? "md:items-stretch md:justify-end md:p-3" : "md:items-center")}>
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cn(
            // slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover)
            "pointer-events-auto relative flex w-full flex-col bg-surface shadow-[var(--shadow-e3)] outline-none",
            // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
            "rounded-t-[24px] md:rounded-2xl",
            large ? "h-[92dvh] md:h-auto md:max-h-[86dvh]" : "max-h-[92dvh] md:max-h-[86dvh]",
            side ? "md:h-full md:max-h-none md:w-[420px]" : wide ? "md:max-w-[640px]" : "md:max-w-[520px]",
            closing ? s.panelOut : entered ? null : s.panel,
            dragging ? s.dragging : entered ? s.settle : null,
          )}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && !closing) setEntered(true);
          }}
          style={drag ? ({ transform: `translate3d(0, ${drag}px, 0)`, "--drag": `${drag}px` } as React.CSSProperties) : undefined}
        >
          <div className="touch-none select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <div className="flex justify-center pt-1.5 md:hidden" aria-hidden>
              <span className="h-[5px] w-9 circle bg-line-strong" />
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2 pt-2 md:px-6 md:pt-5">
              <div className="justify-self-start">{leading}</div>
              <h2 id={titleId} className="truncate text-center text-[17px] font-semibold leading-[22px] text-ink md:text-[20px] md:leading-[25px]">
                {title}
              </h2>
              <button type="button" onClick={requestClose} className="grid h-8 w-8 place-items-center justify-self-end circle bg-surface-3 text-ink-2 transition-[background-color,transform] hover:bg-[#e9edf2] active:scale-90" aria-label="Close">
                <Icon name="close" size={16} strokeWidth={2.25} />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-2 md:px-6" style={{ paddingBottom: footer ? undefined : "max(1.5rem, env(safe-area-inset-bottom))" }}>
            {children}
          </div>
          {footer ? (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <div className="material-bar border-t border-[rgba(15,23,42,.08)] px-4 pt-3 md:rounded-b-2xl md:px-6" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
