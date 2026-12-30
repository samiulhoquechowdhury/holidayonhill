import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Section, Button } from "@/components/Bits";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "What hiring a bike from BeepDrive involves — what you need, what you pay, when you pay it, and what happens if something goes wrong.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS = [
  {
    n: "01",
    title: "Pick a bike and say when",
    body: "Every model's page carries the day rate, the deposit and the kilometre allowance, so there is nothing to ask for a quote on. Four hours is the shortest hire. The price updates as you change the dates.",
  },
  {
    n: "02",
    title: "We call you back",
    body: "Usually within the hour. We confirm the price, check the bike is the right one for where you are going, and agree where to meet. Nothing is charged online.",
  },
  {
    n: "03",
    title: "We bring it to you",
    body: "Anywhere in Guwahati, your hotel, or the airport terminal. We check your licence and Aadhaar against the booking, take the hire and the deposit, and hand over the keys and the helmets.",
  },
  {
    n: "04",
    title: "Ride it",
    body: "Fuel is yours. Traffic fines are yours. Everything else — servicing, the paperwork, roadside help if it stops — is ours.",
  },
  {
    n: "05",
    title: "Bring it back",
    body: "Same place unless you told us otherwise, with as much fuel as it went out with. We look it over, and the deposit goes back the same day.",
  },
];

/**
 * What hiring actually involves.
 *
 * Written to answer the questions somebody asks on the phone before booking,
 * in the order they ask them — not as a feature list. The money section is
 * deliberately blunt: what is included, what is not, and when each is paid.
 */
export default function HowItWorksPage() {
  return (
    <>
      <PageHead
        title="How it works"
        intro="No deposit online, no hidden charges, and the bike comes to you."
      />

      <Section tight>
        <ol className="grid gap-4">
          {STEPS.map((step) => (
            <li
              key={step.n}
              className="border-line rounded-[var(--radius-card)] border p-5 sm:p-6"
            >
              <p className="text-13 tnum font-semibold text-[var(--color-beep-ink)]">
                {step.n}
              </p>
              <h2 className="mt-1.5 text-22 font-semibold">{step.title}</h2>
              <p className="text-15 mt-2 max-w-2xl text-ink-soft">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="What you need">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="border-line rounded-[var(--radius-card)] border p-5">
            <h3 className="text-16 font-semibold">Documents</h3>
            <ul className="text-15 mt-3 grid gap-1.5 text-ink-soft">
              {site.documents.map((doc) => (
                <li key={doc}>— {doc}</li>
              ))}
              <li>— An International Driving Permit, if you are not Indian</li>
            </ul>
            <p className="text-13 mt-3 text-ink-soft">
              The originals, not photographs. We check them and give them
              straight back.
            </p>
          </div>

          <div className="border-line rounded-[var(--radius-card)] border p-5">
            <h3 className="text-16 font-semibold">Age</h3>
            <p className="text-15 mt-3 text-ink-soft">
              18 for a scooter or a commuter. 21 for anything over 300cc,
              because that is what our insurer accepts — the minimum is stated
              on each bike&rsquo;s own page.
            </p>
          </div>
        </div>
      </Section>

      <Section title="What it costs, and when">
        <dl className="grid max-w-3xl gap-3">
          {[
            ["The hire", "On collection. UPI, card or cash."],
            [
              "The deposit",
              "On collection, alongside the hire. Refundable, and returned the day the bike comes back once we have looked it over.",
            ],
            ["Helmets", "Included. Two with a motorcycle, as stated per bike."],
            ["Delivery in Guwahati", "Free."],
            ["Fuel", "Yours. Bring it back at the level it went out at."],
            [
              "Extra kilometres",
              "Only where a bike has an allowance — the rate is on its page. Several of ours are unlimited.",
            ],
            [
              "Late back",
              "Tell us and it is usually fine. Unannounced and over four hours, it is another day.",
            ],
            ["Traffic fines", "Yours, whenever they arrive."],
          ].map(([term, def]) => (
            <div
              key={term}
              className="border-line grid gap-1 border-b pb-3 sm:grid-cols-[12rem_1fr] sm:gap-4"
            >
              <dt className="text-15 font-medium">{term}</dt>
              <dd className="text-15 text-ink-soft">{def}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-14 text-ink-soft">
          The full rules are in the{" "}
          <Link
            href="/terms"
            className="underline underline-offset-4 hover:text-ink"
          >
            hire terms
          </Link>
          . They are short, and worth two minutes before you collect.
        </p>
      </Section>

      <Section title="If something goes wrong">
        <div className="text-15 grid max-w-2xl gap-3 text-ink-soft">
          <p>
            <strong className="text-ink">It stops.</strong> Ring us. We will get
            it going or swap it, wherever you are in Assam. Further out, we will
            tell you honestly how long we will take.
          </p>
          <p>
            <strong className="text-ink">You drop it.</strong> Make sure you are
            all right first, then ring us. Repairs come out of the deposit and
            you pay anything above it, which is why we would rather you were on
            a bike you can handle.
          </p>
          <p>
            <strong className="text-ink">You need it for longer.</strong> Ring
            before the return time, not after. If it is free, it is yours.
          </p>
        </div>
        <p className="mt-7">
          <Button href="/fleet">Pick a bike</Button>
        </p>
      </Section>
    </>
  );
}
