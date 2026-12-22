import type { ReactNode } from "react";

/**
 * The pieces every homepage section repeats.
 *
 * Kept together so the rhythm is decided once: one label style, one heading
 * size, one arrow disc. A section that invents its own heading is the first
 * sign of a page drifting into a collection of pages.
 */

/** The page's width. Slabs fill it; content sits inside with padding. */
export const WRAP = "mx-auto w-full max-w-[86rem] px-3 sm:px-4";

/** The round arrow that means "this whole card goes somewhere". */
export function ArrowDisc({
  tone = "lime",
  className = "",
}: {
  tone?: "lime" | "ink" | "paper";
  className?: string;
}) {
  const tones = {
    lime: "bg-[var(--color-beep)] text-ink",
    ink: "bg-ink text-paper",
    paper: "bg-paper text-ink",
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

/** The small uppercase label with a coloured dot. */
export function Eyebrow({
  children,
  dot = "ember",
  className = "",
}: {
  children: ReactNode;
  dot?: "ember" | "lime";
  className?: string;
}) {
  return (
    <p className={`eyebrow ${className}`}>
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${dot === "lime" ? "bg-[var(--color-beep)]" : "bg-[var(--color-ember)]"}`}
      />
      {children}
    </p>
  );
}

/**
 * A section heading.
 *
 * Wrap the stressed words in `<Accent>`; the serif italic does the emphasis,
 * so the heading never needs a second colour or weight to make its point.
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
      className={`display text-[clamp(2.5rem,6vw,4.75rem)] text-balance ${className}`}
    >
      {children}
    </Tag>
  );
}

export function Accent({ children }: { children: ReactNode }) {
  return <span className="accent">{children}</span>;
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
