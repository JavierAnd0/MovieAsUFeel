"use client";

import { MotionConfig } from "framer-motion";

/** Turns movement off for people who ask their system for reduced motion. */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
