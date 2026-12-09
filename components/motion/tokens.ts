/**
 * Motion tokens, brief v3 §11.1 / §15.2. One source for every spring, easing
 * and duration on the site. Springs use Motion's visualDuration + bounce model
 * (the same idea as SwiftUI's .smooth / .snappy / .bouncy).
 */
export const spring = {
  press: { type: "spring", visualDuration: 0.15, bounce: 0 },
  snappy: { type: "spring", visualDuration: 0.3, bounce: 0.15 },
  smooth: { type: "spring", visualDuration: 0.4, bounce: 0 },
  sheet: { type: "spring", visualDuration: 0.4, bounce: 0.1 },
  bouncy: { type: "spring", visualDuration: 0.35, bounce: 0.35 },
  toast: { type: "spring", visualDuration: 0.35, bounce: 0.2 },
} as const;

export const ease = {
  standard: [0.4, 0, 0.6, 1],
  appleOut: [0, 0, 0.5, 1],
  out: [0.22, 1, 0.36, 1],
  in: [0.4, 0, 1, 1],
  /** React Native out(quad), the app's cart flight curve. */
  outQuad: [0.25, 0.46, 0.45, 0.94],
} as const;

/** Durations in seconds (Motion units). */
export const ms = { instant: 0.1, fast: 0.16, base: 0.24, slow: 0.32, deliberate: 0.48 } as const;

export const press = { button: 0.97, card: 0.98, icon: 0.92 } as const;

/**
 * Add-to-cart flight (APP_PARITY §2.3): the app slides 220 ms on one level;
 * the web path is longer (card to header), so it scales with distance up to 450 ms.
 */
export const flyToCart = { minMs: 220, maxMs: 450, endScale: 0.3, ease: ease.outQuad } as const;

export const toastHoldMs = 2800;
