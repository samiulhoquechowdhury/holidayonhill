"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/**
 * A bar of actions floating at the foot of a phone screen — the app-style
 * "Back / Continue" every booking step needs within reach of a thumb.
 *
 * ## Why it is portalled to `<body>`
 *
 * `position: fixed` is only fixed to the viewport while no ancestor makes a
 * stacking context or containing block. The booking flows sit inside
 * sections that do (`isolate`, transforms from the reveal animation), and
 * the next section down painted over the bar. Rendered straight into
 * `<body>`, its `z-40` is measured against the page itself.
 *
 * Phones only (`sm:hidden`). The caller pads its own content by about 7rem
 * below `sm` so the last field is never hidden underneath.
 */
const subscribe = () => () => {};

export function PhoneActionBar({
  hint,
  children,
}: {
  hint?: string;
  children: React.ReactNode;
}) {
  /* `false` on the server and during hydration, `true` after — a portal
     cannot target `document.body` before there is one. */
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:hidden">
      {hint ? (
        <p className="mx-auto mb-2 w-fit max-w-full rounded-full bg-paper/90 px-3 py-1 text-center text-12 text-ink-soft shadow-[0_4px_16px_-8px_rgb(46_42_36/0.4)] backdrop-blur">
          {hint}
        </p>
      ) : null}
      <div className="flex items-center gap-2 rounded-[1.75rem] border border-[var(--ink-hairline)] bg-paper/85 p-1.5 shadow-[0_12px_40px_-12px_rgb(46_42_36/0.35)] backdrop-blur-xl backdrop-saturate-150">
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** The round back button that sits at the start of the bar. */
export function PhoneBackButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-12 shrink-0 place-items-center rounded-full border border-[var(--ink-hairline-strong)] text-ink transition-transform active:scale-95"
    >
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12.5 4.5 7 10l5.5 5.5" />
      </svg>
    </button>
  );
}

/** The main button that fills the rest of the bar. */
export function PhonePrimaryButton({
  onClick,
  disabled,
  children,
  type = "button",
}: {
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 text-16 text-night-text transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40"
    >
      {children}
    </button>
  );
}
