import type { AwayReason, BikeStatus } from "./fleet";

/**
 * What the site says about whether a bike is free.
 *
 * One function so the card, the bike page, the dock and the booking flow all
 * use the same words for the same state. The office decides the facts in the
 * admin; this only decides how they read.
 */

export type Tone = "free" | "few" | "away";

export type AvailabilityText = {
  tone: Tone;
  /** "Available now", "Back Sat 2 Jan, 6 pm". */
  label: string;
  /** A second line where there is something worth adding. */
  detail: string | null;
};

const AWAY: Record<AwayReason, string> = {
  booked: "Booked",
  service: "In for service",
  repair: "Being repaired",
  reserved: "Reserved",
  other: "Unavailable",
};

/** `Sat 2 Jan, 6 pm` in India, or `Today, 6 pm` / `Tomorrow, 9 am`. */
export function friendlyWhen(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const day = (d: Date) =>
    d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const tomorrow = new Date(now.getTime() + 86_400_000);
  /* Minutes in India, which is half an hour off UTC. */
  const onTheHour = Math.round(at.getTime() / 60_000 + 330) % 60 === 0;
  const time = at
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: onTheHour ? undefined : "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    })
    .replace(/\s?(am|pm)/i, (m) => ` ${m.trim().toLowerCase()}`);

  if (day(at) === day(now)) return `Today, ${time}`;
  if (day(at) === day(tomorrow)) return `Tomorrow, ${time}`;
  return `${at.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  })}, ${time}`;
}

export function describeStatus(
  status: BikeStatus | undefined,
): AvailabilityText | null {
  /* No answer from the API: say nothing rather than guess. */
  if (!status) return null;

  if (status.unitsFree > 0) {
    if (status.unitsTotal > 1 && status.unitsFree === 1) {
      return { tone: "few", label: "Last one available", detail: null };
    }
    return { tone: "free", label: "Available now", detail: null };
  }

  const why = AWAY[status.reason ?? "booked"];
  if (status.nextFreeAt) {
    return {
      tone: "away",
      label: `Free from ${friendlyWhen(status.nextFreeAt)}`,
      detail: why,
    };
  }
  return {
    tone: "away",
    label: why === "Booked" ? "Fully booked" : why,
    detail: "Until further notice — ask us",
  };
}
