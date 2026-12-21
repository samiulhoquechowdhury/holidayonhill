import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Section, Button } from "@/components/Bits";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Ring, message or email BeepDrive in Guwahati about hiring a two-wheeler, a longer rental, or a model we do not list.",
  alternates: { canonical: "/contact" },
};

/**
 * How to reach us.
 *
 * ## Why there is no contact form here
 *
 * There would be two write paths into the business for the same conversation,
 * and a form is the slower one: somebody asking "do you have two Classics for
 * Saturday" wants an answer in a minute, not an email in the morning. The
 * booking form is the form this site needs, and it is on the bike.
 *
 * If the client wants an enquiry inbox, the main site already has one with a
 * triage screen in the office, and this would post to it rather than growing
 * its own.
 */
export default function ContactPage() {
  return (
    <>
      <PageHead
        title="Talk to us"
        intro="Quickest by phone. We answer during the day and most of the evening."
      />

      <Section tight>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="border-line rounded-[var(--radius-card)] border p-6">
            <h2 className="text-16 font-semibold">Phone</h2>
            <p className="tnum mt-2 text-22">
              <a
                href={`tel:${site.contact.phone.replace(/\s/g, "")}`}
                className="underline-offset-4 hover:underline"
              >
                {site.contact.phone}
              </a>
            </p>
            <p className="mt-2 text-14 text-ink-soft">
              For anything about a booking you have already made, have the
              reference to hand.
            </p>
          </div>

          <div className="border-line rounded-[var(--radius-card)] border p-6">
            <h2 className="text-16 font-semibold">Email</h2>
            <p className="mt-2 text-18">
              <a
                href={`mailto:${site.contact.email}`}
                className="underline-offset-4 hover:underline"
              >
                {site.contact.email}
              </a>
            </p>
            <p className="mt-2 text-14 text-ink-soft">
              Best for longer rentals, a company account, or anything with
              paperwork attached.
            </p>
          </div>

          <div className="border-line rounded-[var(--radius-card)] border p-6 sm:col-span-2">
            <h2 className="text-16 font-semibold">Where we are</h2>
            <p className="text-15 mt-2 text-ink-soft">{site.contact.address}</p>
            <p className="mt-2 text-14 text-ink-soft">
              You do not need to come to us — we bring the bike to you anywhere
              in {site.city}, including the airport.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Booking is faster than asking">
        <p className="text-15 max-w-2xl text-ink-soft">
          Every bike&rsquo;s page has its rate, its deposit and its kilometre
          rule on it, and booking holds the machine for your dates straight
          away. Nothing is charged until you collect it, and cancelling more
          than a day ahead costs nothing — so there is no reason to ask first
          and book later.
        </p>
        <p className="mt-6 flex flex-wrap gap-3">
          <Button href="/fleet">See the fleet</Button>
          <Button href="/how-it-works" tone="outline">
            What hiring involves
          </Button>
        </p>
      </Section>

      <Section tight>
        <p className="rounded-[var(--radius-card)] bg-shell px-5 py-4 text-14 text-ink-soft">
          Looking for a guided trip, a homestay or a ride with a group rather
          than a bike on its own?{" "}
          <a
            href="https://holidayonhill.com"
            className="underline underline-offset-4 hover:text-ink"
          >
            Holiday on Hill
          </a>{" "}
          is ours too, and it does exactly that.{" "}
          <Link
            href="/places"
            className="underline underline-offset-4 hover:text-ink"
          >
            Or see where people ride these
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
