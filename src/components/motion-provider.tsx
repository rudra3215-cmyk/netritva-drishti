"use client";

import { MotionConfig } from "motion/react";

/**
 * When the reader asks their system for less motion, motion components keep
 * their fades but drop movement, scaling and layout animation.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
