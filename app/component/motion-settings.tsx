"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** For visitors who ask for reduced motion, everything only fades: nothing moves, grows or turns. */
export default function MotionSettings({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
