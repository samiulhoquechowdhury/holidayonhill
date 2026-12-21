import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { Button } from "@/components/Bits";

export const metadata: Metadata = {
  title: "Your bike is held",
  /*
   * A confirmation carries a reference in its URL. It must never be indexed,
   * and a crawler that has one should not follow it either.
   */
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The confirmation.
 *
 * ## Why it does not read the rental back
 *
 * It could fetch `/rentals/:reference` and print the dates — but that
 * endpoint is staff-only, and opening it to anybody holding a reference would
 * make a six-character code the only thing between a stranger and a
 * customer's name, phone number and address. Six characters is not a
 * password.
 *
 * So this page says what it can say safely: the reference, and what happens
 * next. The details go to the customer by phone, from somebody who has looked
 * at the booking.
 */
export default async function BookedPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;

  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <p className="text-12 font-medium tracking-[0.1em] text-[var(--color-beep-ink)] uppercase">
        Booked
      </p>
      <h1 className="text-40 mt-2 font-semibold">That bike is yours.</h1>

      <p className="mt-5 text-18 text-ink-soft">
        We have held it for your dates. Your reference is{" "}
        <strong className="tnum font-semibold text-ink">
          {reference.toUpperCase()}
        </strong>{" "}
        — keep it for when you call us.
      </p>

      <div className="border-line mt-8 rounded-[var(--radius-card)] border bg-shell p-5">
        <h2 className="text-15 font-semibold">What happens now</h2>
        <ol className="text-15 mt-3 grid gap-3 text-ink-soft">
          <li>
            <strong className="text-ink">We call you.</strong> Usually within
            the hour, to confirm the price and arrange where to meet.
          </li>
          <li>
            <strong className="text-ink">You pay on collection,</strong> not
            online — the hire and the deposit together, by UPI, card or cash.
          </li>
          <li>
            <strong className="text-ink">
              Bring your licence and Aadhaar.
            </strong>{" "}
            We check them against the booking and hand over the keys and the
            helmets.
          </li>
          <li>
            <strong className="text-ink">The deposit comes back</strong> when
            the bike does, once we have looked it over.
          </li>
        </ol>
      </div>

      <p className="text-15 mt-8 text-ink-soft">
        Need to change the dates, or cancel? Ring{" "}
        <a
          href={`tel:${site.contact.phone.replace(/\s/g, "")}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          {site.contact.phone}
        </a>{" "}
        and quote the reference. There is no charge for cancelling more than 24
        hours before you collect.
      </p>

      <div className="mt-9 flex flex-wrap gap-3">
        <Button href="/fleet">Hire another bike</Button>
        <Button href="/places" tone="outline">
          Where to ride it
        </Button>
      </div>

      <p className="text-13 mt-8 text-ink-soft">
        Nothing arrived by email? We do not send one yet —{" "}
        <Link href="/contact" className="underline underline-offset-4">
          tell us
        </Link>{" "}
        if you would rather have written confirmation and we will send it by
        hand.
      </p>
    </div>
  );
}
