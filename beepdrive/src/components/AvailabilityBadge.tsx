import type { AvailabilityText } from "@/lib/availability";

/**
 * "Available now" with a live dot, or "Free from Sat, 2 Jan, 6 pm".
 *
 * Colour is never the only signal: the words carry the state, and the dot
 * pulses only when something is free, so a still grey dot and the text say
 * the same thing to somebody who cannot tell lime from amber.
 */
export function AvailabilityBadge({
  text,
  size = "md",
  onPhoto = false,
}: {
  text: AvailabilityText | null;
  size?: "sm" | "md";
  /** Over a photograph: a glass pill rather than a tinted one. */
  onPhoto?: boolean;
}) {
  if (!text) return null;

  const tone =
    text.tone === "free"
      ? "text-[var(--color-beep-ink)]"
      : text.tone === "few"
        ? "text-[oklch(0.84_0.15_80)]"
        : "text-[oklch(0.78_0.12_30)]";

  return (
    <span
      className={[
        "inline-flex max-w-full items-center gap-2 font-medium",
        /* Small sits in tight cards and truncates; full size wraps. */
        size === "sm"
          ? "rounded-full px-2.5 py-1 text-12"
          : "text-13 rounded-2xl px-3 py-1.5",
        onPhoto ? "glass text-bone" : "border-line bg-sunken border text-ink",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={`relative flex size-2 shrink-0 ${tone}`}
      >
        {text.tone === "away" ? null : (
          <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60 motion-reduce:hidden" />
        )}
        <span className="relative size-2 rounded-full bg-current" />
      </span>
      <span className={size === "sm" ? "truncate" : "min-w-0"}>
        {text.label}
        {text.detail ? (
          <span className="font-normal text-ink-soft"> · {text.detail}</span>
        ) : null}
      </span>
    </span>
  );
}
