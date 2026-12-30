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
  const ref = reference.toUpperCase();
  const whatsapp = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(
    `Hi BeepDrive, I have just booked. My reference is ${ref}.`,
  )}`;

  const next = [
    {
      title: "We call you",
      body: "Usually within the hour, to confirm the price and where to meet.",
    },
    {
      title: "You pay on collection",
      body: "The hire and the deposit together, by UPI, card or cash. Nothing online.",
    },
    {
      title: "Bring your licence and Aadhaar",
      body: "We check them, then hand over the keys and the helmets.",
    },
    {
      title: "The deposit comes back",
      body: "When the bike does, once we have looked it over.",
    },
  ];

  return (
    <div className="relative mx-auto max-w-2xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-10 -z-10 mx-auto h-72 max-w-xl rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--color-beep) 35%, transparent), transparent)",
        }}
      />

      <div className="booked-tick grid size-16 place-items-center rounded-full bg-[var(--color-beep)] text-night shadow-[0_0_60px_-10px_var(--color-beep)]">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12l5 5L20 7" className="booked-tick-path" />
        </svg>
      </div>

      <p className="eyebrow mt-8 text-[var(--color-beep-ink)]">Booked</p>
      <h1 className="display mt-3 text-[clamp(2.6rem,8vw,4.2rem)] leading-[0.95]">
        That bike is{" "}
        <span className="accent text-[var(--color-beep-ink)]">yours.</span>
      </h1>
      <p className="mt-5 text-16 text-ink-soft sm:text-18">
        We have held it for your dates. Keep your reference for when we call.
      </p>

      <div className="border-line mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border bg-shell p-5">
        <div>
          <p className="text-12 tracking-[0.14em] text-ink-faint uppercase">
            Your reference
          </p>
          <p className="tnum display mt-1 text-[2rem] tracking-[0.04em]">
            {ref}
          </p>
        </div>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="press flex h-12 items-center rounded-full bg-[var(--color-beep)] px-5 text-14 font-semibold text-night"
        >
          Send it on WhatsApp
        </a>
      </div>

      <h2 className="text-15 mt-10 font-semibold">What happens now</h2>
      <ol className="mt-4 grid gap-3">
        {next.map((step, i) => (
          <li
            key={step.title}
            className="border-line flex gap-4 rounded-2xl border bg-paper p-4"
          >
            <span className="tnum text-13 grid size-8 shrink-0 place-items-center rounded-full border border-[var(--color-beep)] font-semibold text-[var(--color-beep-ink)]">
              {i + 1}
            </span>
            <span>
              <span className="text-15 block font-medium">{step.title}</span>
              <span className="block text-14 text-ink-soft">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-8 text-14 text-ink-soft">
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

      <p className="text-13 mt-8 text-ink-faint">
        Nothing arrived by email? We do not send one yet —{" "}
        <Link href="/contact" className="underline underline-offset-4">
          tell us
        </Link>{" "}
        if you would rather have written confirmation.
      </p>
    </div>
  );
}
