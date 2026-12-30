import type { Bike } from "./fleet";

/**
 * The browser's copy of the pricing rule, for a running total while the
 * live quote is on its way.
 *
 * The same dynamic program as the API's `quote`, and deliberately not the
 * authority: the total that is booked is the one the API works out. If the
 * two ever disagree the server wins, because it is the one that writes the
 * row.
 */
export function estimate(
  bike: Pick<Bike, "pricePerDay" | "pricePerWeek" | "pricePerMonth">,
  days: number,
): number {
  const horizon = days + 30;
  const cost: number[] = new Array(horizon + 1).fill(Number.POSITIVE_INFINITY);
  cost[0] = 0;

  for (let d = 1; d <= horizon; d += 1) {
    let best = cost[d - 1]! + bike.pricePerDay;
    if (bike.pricePerWeek !== null) {
      best = Math.min(best, cost[Math.max(0, d - 7)]! + bike.pricePerWeek);
    }
    if (bike.pricePerMonth !== null) {
      best = Math.min(best, cost[Math.max(0, d - 30)]! + bike.pricePerMonth);
    }
    cost[d] = best;
  }

  let cheapest = cost[days]!;
  for (let d = days; d <= horizon; d += 1)
    cheapest = Math.min(cheapest, cost[d]!);
  return cheapest;
}

/** The server's rule: any part of a day is a whole day. */
export function chargedDays(fromMs: number, toMs: number): number {
  return Math.max(1, Math.ceil((toMs - fromMs) / 86_400_000));
}
