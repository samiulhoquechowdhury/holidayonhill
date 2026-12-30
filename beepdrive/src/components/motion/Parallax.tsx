"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

/**
 * A layer that moves at its own speed as its section scrolls past.
 *
 * `speed` is a fraction of the section's travel: 0 is fixed to the page,
 * positive drifts slower than the page (it sinks behind), negative runs
 * ahead of it. Stack a few at different speeds and you have depth.
 *
 * Transform only, so it is composited and never reflows. Under reduced
 * motion the layer is rendered still.
 */
export function Parallax({
  children,
  speed = 0.2,
  scale,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  /** Optional zoom across the same travel, e.g. `[1.18, 1]`. */
  scale?: [number, number];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.4,
  });
  const y = useTransform(smooth, [0, 1], [`${-speed * 50}%`, `${speed * 50}%`]);
  const s = useTransform(smooth, [0, 1], scale ?? [1, 1]);

  return (
    <div ref={ref} className={className}>
      <motion.div
        className="size-full will-change-transform"
        style={reduce ? undefined : { y, scale: s }}
      >
        {children}
      </motion.div>
    </div>
  );
}
