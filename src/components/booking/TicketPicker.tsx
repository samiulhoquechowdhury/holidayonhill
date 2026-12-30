"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/currency";
import { formatRange } from "@/lib/date";
import { Button } from "@/components/primitives/Button";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { PaxStepper } from "./BookingWidget";
import { StickyBookingBar } from "./StickyBookingBar";
import { BookingRequestDialog } from "./BookingRequestDialog";
import type { NEEvent } from "@/content/types";

/**
 * Event ticket selection. One tier at a time with a quantity, rather than a
 * cart — every event we sell is a single decision, and a cart would invite
 * people to build orders we cannot actually fulfil across tiers.
 */
export function TicketPicker({
  event,
  className,
}: {
  event: NEEvent;
  className?: string;
}) {
  const [tierName, setTierName] = useState(event.tickets[0]?.name ?? "");
  const [quantity, setQuantity] = useState(2);

  const tier =
    event.tickets.find((t) => t.name === tierName) ?? event.tickets[0];
  const maxQuantity = Math.min(10, tier.remaining ?? 10);
  const total = useMemo(() => tier.price * quantity, [tier, quantity]);
  const free = tier.price === 0;

  /*
   * Opens the request dialog. This pushed to `/checkout`, a route that does
   * not exist — every event page's booking button returned 404. Tickets come
   * from the organisers and are issued by the office, so a request is what
   * this step honestly is.
   */
  const [requesting, setRequesting] = useState(false);

  return (
    <>
      <section
        aria-labelledby="ticket-heading"
        className={cn(
          "rounded-[var(--radius-panel)] bg-plate p-7 shadow-[var(--shadow-soft)] lg:p-8",
          className,
        )}
      >
        <h2 id="ticket-heading" className="u-sr-only">
          Tickets for {event.name}
        </h2>

        <Eyebrow>{formatRange(event.startDate, event.endDate)}</Eyebrow>
        <p className="mt-2 text-18">{event.venue}</p>

        <div className="mt-7">
          <Eyebrow className="mb-3">Ticket type</Eyebrow>
          <fieldset>
            <legend className="u-sr-only">Choose a ticket tier</legend>
            <ul className="flex flex-col gap-2">
              {event.tickets.map((option) => {
                const id = `tier-${option.name.replace(/\s+/g, "-")}`;
                const isSelected = option.name === tier.name;
                const soldOut = option.remaining === 0;

                return (
                  <li key={option.name}>
                    <label
                      htmlFor={id}
                      className={cn(
                        "flex cursor-pointer flex-col gap-2 border px-4 py-4",
                        "rounded-[var(--radius-input)] transition-colors duration-[var(--dur-micro)] ease-brand",
                        soldOut && "cursor-not-allowed opacity-50",
                        isSelected
                          ? "border-ink bg-[rgb(46_42_36/0.04)]"
                          : "border-[var(--ink-hairline)] hover:border-[var(--ink-hairline-strong)]",
                        "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sage",
                      )}
                    >
                      <input
                        id={id}
                        type="radio"
                        name="tier"
                        value={option.name}
                        checked={isSelected}
                        disabled={soldOut}
                        onChange={() => {
                          setTierName(option.name);
                          setQuantity((q) =>
                            Math.min(q, option.remaining ?? 10),
                          );
                        }}
                        className="u-sr-only"
                      />
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-16">{option.name}</span>
                        <span className="u-num shrink-0 text-16">
                          {option.price === 0
                            ? "Free"
                            : formatINR(option.price)}
                        </span>
                      </span>
                      <span className="text-14 text-ink-soft">
                        {option.description}
                      </span>
                      {option.remaining !== null ? (
                        <span
                          className={cn(
                            "u-label",
                            option.remaining <= 50
                              ? "text-ember-ink"
                              : "text-ink-faint",
                          )}
                        >
                          {option.remaining === 0
                            ? "Sold out"
                            : `${option.remaining} remaining`}
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </div>

        {tier.perks.length > 0 ? (
          <div className="mt-7">
            <Eyebrow className="mb-3">This ticket includes</Eyebrow>
            <ul className="flex flex-col gap-2">
              {tier.perks.map((perk) => (
                <li key={perk} className="flex gap-3 text-14 text-ink-soft">
                  <span aria-hidden="true" className="text-sage">
                    —
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-7">
          <Eyebrow className="mb-3">How many</Eyebrow>
          <PaxStepper
            value={quantity}
            onChange={setQuantity}
            max={maxQuantity}
            label="Tickets"
          />
        </div>

        <div className="mt-7 flex items-baseline justify-between gap-4 border-t border-[var(--ink-hairline)] pt-5">
          <p className="u-label">Total</p>
          <p className="u-num font-display text-22 leading-none">
            {free ? "Free" : formatINR(total)}
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          block
          className="mt-6"
          disabled={tier.remaining === 0}
          onClick={() => setRequesting(true)}
        >
          {free ? "Register attendance" : "Request tickets"}
        </Button>

        <p className="mt-4 text-14 text-ink-soft">
          Event tickets are non-refundable once issued, because the organisers
          do not refund us.
        </p>
      </section>

      <StickyBookingBar
        label={`${quantity} × ${tier.name}`}
        amount={total}
        amountLabel="Total for your tickets"
        ctaLabel={free ? "Register" : "Request"}
        onCta={() => setRequesting(true)}
        disabled={tier.remaining === 0}
        watchId="ticket-heading"
      />

      <BookingRequestDialog
        open={requesting}
        onClose={() => setRequesting(false)}
        summary={[
          { label: "Event", value: event.name },
          { label: "Tier", value: tier.name },
          {
            label: "Tickets",
            value: `${quantity} × ${free ? "free" : formatINR(tier.price)}`,
          },
        ]}
        request={{
          kind: "event",
          title: event.name,
          slug: event.slug,
          date: event.startDate,
          pax: quantity,
          option: tier.name,
          total,
        }}
      />
    </>
  );
}
