"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Fade-and-rise a block as it scrolls into view.
 *
 * ## Why it hides the element from script rather than from CSS
 *
 * The usual pattern puts `opacity: 0` in the stylesheet and lets script
 * reveal it. That is one failed hydration away from a blank page — and on
 * the connection this site is actually opened on, a bundle that never
 * arrives is a real Tuesday, not a hypothetical. Here the hidden state keys
 * off `data-reveal="ready"`, which is set in this effect, *after* an
 * observer exists to undo it. No script, slow script, dead script: nothing
 * is ever hidden and the page reads normally.
 *
 * ## Why it unobserves after the first time
 *
 * A reveal that replays every time you scroll past is a nervous tic rather
 * than an entrance, and it keeps an observer alive on every section of the
 * page for the whole visit.
 *
 * ## Reduced motion
 *
 * Handled in CSS, not here — see the `[data-reveal="ready"]` rules in
 * globals.css. Doing it in script would mean reading a media query at mount
 * and missing the case where somebody changes the setting mid-visit.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  /** Milliseconds. Use to stagger siblings — 60ms apart reads as a sequence. */
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    /*
     * An element already on screen at mount is revealed immediately rather
     * than animated. Animating it would mean a visible flash of nothing on
     * a short page where everything is above the fold.
     */
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      /* A little before it arrives, so the motion finishes as it lands. */
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    node.dataset.reveal = "ready";
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={className}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
