"use client";
/**
 * Lottie player on lottie-web's light SVG build (brief v3 §11.5, §12), loaded
 * only when the element comes near the viewport. Plays while visible, pauses
 * off-screen. Reduced motion: shows one still frame (the last for one-shot
 * animations, the first for loops). Files live in /illustrations/lottie/.
 */
import { useEffect, useRef } from "react";
import { cn } from "@/lib/format";

type Player = {
  play(): void;
  pause(): void;
  destroy(): void;
  goToAndStop(v: number, isFrame?: boolean): void;
  totalFrames: number;
  addEventListener(name: string, cb: () => void): void;
};

export function Lottie({ src, loop = false, className, style, label }: { src: string; loop?: boolean; className?: string; style?: React.CSSProperties; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let player: Player | null = null;
    let visible = false;
    let cancelled = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const start = async () => {
      const [{ default: lottie }, data] = await Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch(src).then((r) => (r.ok ? r.json() : null)),
      ]);
      if (cancelled || !data) return;
      player = lottie.loadAnimation({ container: el, renderer: "svg", loop: loop && !reduce, autoplay: false, animationData: data }) as unknown as Player;
      player.addEventListener("DOMLoaded", () => {
        if (!player) return;
        if (reduce) player.goToAndStop(loop ? 0 : player.totalFrames - 1, true);
        else if (visible) player.play();
      });
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !player && !cancelled) void start();
        else if (player && !reduce) {
          if (visible) player.play();
          else player.pause();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      player?.destroy();
    };
  }, [src, loop]);
  return <div ref={ref} style={style} className={cn("[&_svg]:block", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
