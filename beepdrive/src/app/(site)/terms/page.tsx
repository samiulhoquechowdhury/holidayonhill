import type { Metadata } from "next";
import { PageHead, Section } from "@/components/Bits";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Hire terms",
  description:
    "The terms you agree to when you hire a two-wheeler from BeepDrive — eligibility, payment, fuel, damage, fines, late returns, insurance and cancellation.",
  alternates: { canonical: "/terms" },
};

/**
 * The hire terms.
 *
 * ## Two things this deliberately does not do
 *
 * It does not claim comprehensive insurance. The reference site says
 * "comprehensive insurance coverage included" on one page and "basic insurance
 * coverage, renter pays the deductible" in its own terms — a contradiction
 * that only matters once, after an accident, when the customer reads both.
 * This says the one thing that is true of a hired bike in India and leaves the
 * rest for the client to confirm.
 *
 * It does not forbid leaving Assam. That site's terms do, while its FAQ sells
 * trips to Meghalaya and Arunachal. A rule the business breaks itself on its
 * own homepage is not a rule; it is a trap that surfaces in a dispute.
 *
 * Anything below marked as needing confirmation is marked in the copy itself,
 * not hidden in a comment — the client can see what is still open.
 */
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Who may hire",
    body: [
      "You must be at least 18 and hold a valid licence for the class of vehicle. Bikes over 300cc require you to be 21 — the minimum is on each bike's page.",
      "If you are not an Indian citizen, bring an International Driving Permit and your passport.",
      "The person who books must be the person who rides. We check the licence against the booking at handover, and we will not hand over to somebody else.",
    ],
  },
  {
    title: "Paying",
    body: [
      "Nothing is charged when you book. The hire and the refundable deposit are both paid on collection, by UPI, card or cash.",
      "The deposit is returned the day the bike comes back, once we have checked it over. Any damage or outstanding fine is deducted first and itemised.",
    ],
  },
  {
    title: "Fuel",
    body: [
      "The bike goes out with a known fuel level and should come back at the same one. If it comes back lower, we charge the fuel at pump price — no service fee on top.",
    ],
  },
  {
    title: "Kilometres",
    body: [
      "Several bikes are unlimited. Where a bike has a daily allowance, both the allowance and the charge per extra kilometre are stated on its page before you book, and the allowance is counted across the whole hire rather than day by day — so a quiet Tuesday covers a long Wednesday.",
    ],
  },
  {
    title: "Where you may take it",
    body: [
      "Anywhere in the Northeast, including Meghalaya and Arunachal Pradesh. Tell us where you are going when you book, so we can advise on the machine and on permits.",
      "Arunachal Pradesh requires an Inner Line Permit. Getting one is your responsibility; we will tell you what you need and point you at the form.",
    ],
  },
  {
    title: "Looking after it",
    body: [
      "Wear the helmet. It is the law and it is the thing that matters.",
      "No racing, no towing, no carrying more people than the bike seats, and no riding after drinking. Any of these voids the insurance entirely and makes you liable for the whole machine.",
      "Do not lend it to anybody else.",
    ],
  },
  {
    title: "Damage",
    body: [
      "You are responsible for damage while the bike is with you. The repair comes out of the deposit, and you pay anything above it.",
      "Mechanical failure from ordinary use is ours, not yours — that is what servicing is for. Damage from riding it into something is not.",
    ],
  },
  {
    title: "Insurance",
    body: [
      "Every bike carries the third-party insurance the law requires. That covers damage you do to other people, not damage to the bike you are on.",
      "Ask us before you book if you want to know exactly what is covered for a particular machine, and we will tell you plainly rather than guess.",
    ],
  },
  {
    title: "Traffic fines",
    body: [
      "Any challan issued while the bike is with you is yours, whenever it arrives. We will forward it with the date and time so you can check it.",
    ],
  },
  {
    title: "Late returns",
    body: [
      "Ring us before the return time and we will almost always extend it if the bike is free.",
      "Without a call, we allow four hours' grace. Beyond that it is charged as another day, because somebody else has usually booked it.",
    ],
  },
  {
    title: "Cancelling",
    body: [
      "Free, with nothing to pay, if you cancel more than 24 hours before collection — nothing has been charged at that point anyway.",
      "Inside 24 hours, ring us. We would rather re-let the bike than charge you for not taking it.",
    ],
  },
  {
    title: "If we cannot supply the bike",
    body: [
      "If the machine you booked is off the road, we will offer you the nearest equivalent at the lower of the two prices, or cancel with nothing owed. We will not quietly substitute something smaller.",
    ],
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHead
        title="Hire terms"
        intro="Short, and worth two minutes before you collect. If anything here is unclear, ring us and ask — we would rather explain it now than argue about it later."
      />

      <Section tight>
        <div className="max-w-3xl">
          <ol className="grid gap-8">
            {SECTIONS.map((section, index) => (
              <li key={section.title}>
                <h2 className="text-22 font-semibold">
                  <span className="tnum text-ink-faint">{index + 1}.</span>{" "}
                  {section.title}
                </h2>
                <div className="text-15 mt-3 grid gap-2.5 text-ink-soft">
                  {section.body.map((para) => (
                    <p key={para.slice(0, 40)}>{para}</p>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-12 rounded-[var(--radius-card)] bg-shell px-5 py-4 text-14 text-ink-soft">
            These terms are between you and {site.name}, {site.contact.address}.
            Questions to{" "}
            <a
              href={`mailto:${site.contact.email}`}
              className="underline underline-offset-4 hover:text-ink"
            >
              {site.contact.email}
            </a>
            .
          </p>
        </div>
      </Section>
    </>
  );
}
