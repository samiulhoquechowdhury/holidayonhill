import type { ReactNode } from "react";

/**
 * The pieces every homepage section repeats, so the rhythm is decided once:
 * one width, one label, one heading size, one arrow.
 */

/** The page's width. Sections sit inside it with their own padding. */
export const WRAP = "mx-auto w-full max-w-[90rem] px-5 sm:px-10 lg:px-14";

/** The round arrow that means "this whole card goes somewhere". */
export function ArrowDisc({
  tone = "lime",
  className = "",
}: {
  tone?: "lime" | "ink" | "paper" | "night";
  className?: string;
}) {
  const tones = {
    lime: "bg-[var(--color-beep)] text-night",
    ink: "bg-ink text-paper",
    paper: "bg-paper text-ink",
    night: "bg-night text-[var(--color-beep)]",
  };
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-[var(--t-med)] ease-[var(--ease-spring)] group-hover:rotate-45 ${tones[tone]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
    </span>
  );
}

/** The small uppercase label with a glowing dot. */
export function Eyebrow({
  children,
  dot = "lime",
  className = "",
}: {
  children: ReactNode;
  dot?: "ember" | "lime";
  className?: string;
}) {
  return (
    <p className={`eyebrow text-ink-soft ${className}`}>
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${dot === "lime" ? "bg-[var(--color-beep)] shadow-[0_0_10px_var(--color-beep)]" : "bg-[var(--color-ember)]"}`}
      />
      {children}
    </p>
  );
}

/**
 * A section heading. Wrap the stressed words in `<Accent>`: the serif italic
 * in lime does the emphasis, so nothing else has to.
 */
export function Heading({
  children,
  className = "",
  as: Tag = "h2",
}: {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Tag
      className={`display text-[clamp(2.75rem,7vw,6.5rem)] text-balance ${className}`}
    >
      {children}
    </Tag>
  );
}

export function Accent({ children }: { children: ReactNode }) {
  return (
    <span className="accent pr-[0.04em] text-[var(--color-beep-ink)]">
      {children}
    </span>
  );
}

/** An icon in a disc, top-left of a service or rate card. */
export function IconDisc({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-12 items-center justify-center rounded-full ${className}`}
    >
      {children}
    </span>
  );
}
