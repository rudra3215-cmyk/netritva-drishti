/**
 * Motion tokens (UI_BRIEF.md section 2). Use only these.
 * Durations in seconds, as the motion library expects.
 */
export const ease = [0.2, 0.8, 0.2, 1] as const;
export const spring = { type: "spring", stiffness: 400, damping: 32 } as const;
export const dur = { 1: 0.12, 2: 0.2, 3: 0.32 } as const;

/** Page and list entry: fade, rise 6px, children 30ms apart, at most 8 staggered. */
export const enter = {
  hidden: { opacity: 0, y: 6 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: dur[3], ease, delay: Math.min(i, 7) * 0.03 } }),
};

/** Numbers count up over this long, never jump. */
export const COUNT_MS = 600;
