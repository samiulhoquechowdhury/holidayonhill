import type { Metadata } from "next";
import Link from "next/link";
import { getDestinations, getFaqs } from "@/lib/content-db";

export const metadata: Metadata = {
  alternates: { canonical: "/ilp" },
  title: "Inner Line Permits",
  description:
    "Which Northeast states need an Inner Line Permit, how long they take, and how we process them for every traveller at no charge.",
};

/**
 * Inner Line Permits — a reference page.
 *
 * Asked for as "just the important information, no drama": somebody arrives
 * here with one question (do I need a permit, and how do I get one), so the
 * page answers it top to bottom in plain type. No illustrated hero, no
 * scroll animations, no decorative sections — a heading, a table, three
 * short lists, the questions, and the one button.
 *
 * Every fact is the one the site already stated: the states come from the
 * destinations table, the documents from the application form, the
 * questions from the FAQ table (topic "permits").
 */
export default async function ILPPage() {
  const destinations = await getDestinations();
  const permitFaqs = (await getFaqs()).filter((f) => f.topic === "permits");
  const needILP = destinations.filter((d) => d.requiresILP).map((d) => d.name);

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-[calc(var(--header-h)+3rem)] pb-24 sm:px-8">
      <header className="border-b border-[var(--ink-hairline-strong)] pb-10">
        <p className="u-label text-ink-faint">Permits</p>
        <h1 className="mt-4 text-48 leading-[1.05]">Inner Line Permits</h1>
        <p className="mt-5 text-18 leading-[1.6] text-ink-soft">
          {needILP.length > 0
            ? `${listOf(needILP)} need an Inner Line Permit for Indian nationals. `
            : ""}
          We apply for it for every traveller on every booking, at no charge.
          Where a state levies a government fee, it is passed through at cost.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/ilp/apply"
            className="inline-flex min-h-12 items-center rounded-full bg-ink px-7 text-16 text-night-text transition-opacity hover:opacity-90"
          >
            Apply for a permit
          </Link>
          <Link
            href="/account/permits"
            className="inline-flex min-h-11 items-center text-16 text-ink-soft underline underline-offset-4 hover:text-ink"
          >
            Check an application
          </Link>
        </div>
      </header>

      <Block title="Which states need a permit">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left text-16">
            <caption className="u-sr-only">
              Permit requirements by state, for Indian and foreign nationals
            </caption>
            <thead>
              <tr className="border-b border-[var(--ink-hairline-strong)]">
                <th
                  scope="col"
                  className="u-label py-3 pr-4 font-normal text-ink-faint"
                >
                  State
                </th>
                <th
                  scope="col"
                  className="u-label py-3 pr-4 font-normal text-ink-faint"
                >
                  Indian nationals
                </th>
                <th
                  scope="col"
                  className="u-label py-3 font-normal text-ink-faint"
                >
                  Foreign nationals
                </th>
              </tr>
            </thead>
            <tbody>
              {destinations.map((d) => (
                <tr
                  key={d.slug}
                  className="border-b border-[var(--ink-hairline)]"
                >
                  <th scope="row" className="py-3.5 pr-4 font-normal text-ink">
                    {d.name}
                  </th>
                  <td
                    className={`py-3.5 pr-4 ${d.requiresILP ? "text-ink" : "text-ink-faint"}`}
                  >
                    {d.requiresILP ? "Inner Line Permit" : "Not required"}
                  </td>
                  <td
                    className={`py-3.5 ${d.requiresPAP ? "text-ink" : "text-ink-faint"}`}
                  >
                    {d.requiresPAP ? "Protected Area Permit" : "Not required"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-16 leading-[1.7] text-ink-soft">
          In Sikkim, north Sikkim, Nathu La and Tsomgo each need their own
          protected-area permission as well, which we arrange from Gangtok.
          Protected Area Permits for foreign nationals take considerably longer
          than an Inner Line Permit.
        </p>
      </Block>

      <Block title="What you need">
        <ul className="grid gap-2.5 text-16 leading-[1.7] text-ink-soft">
          <Item>
            Each traveller&rsquo;s full name, exactly as it appears on their
            identity document. A mismatch is the most common reason a permit is
            refused.
          </Item>
          <Item>Date of birth and nationality.</Item>
          <Item>
            One identity document number: Aadhaar, Voter ID, passport or driving
            licence.
          </Item>
          <Item>The dates you enter and leave the state.</Item>
          <Item>An email address and a mobile number.</Item>
        </ul>
        <p className="mt-4 text-16 text-ink-soft">
          One application covers one state and up to seven travellers.
        </p>
      </Block>

      <Block title="How long it takes">
        <p className="text-16 leading-[1.7] text-ink-soft">
          Arunachal Pradesh, Nagaland and Mizoram issue permits electronically,
          usually in{" "}
          <strong className="font-medium text-ink">3 to 7 working days</strong>.
          Manipur is more variable. We apply the same day your details reach us,
          so apply as early as you can.
        </p>
      </Block>

      <Block title="How it works">
        <ol className="grid gap-4 text-16 leading-[1.7] text-ink-soft">
          {[
            "You book a trip or send an application, with each traveller's details.",
            "We apply to the state the same day.",
            "The permit arrives by email as a PDF and appears in your account under My permits.",
            "Carry a printed copy and your identity document. Check-posts are not always online, and you show ID in person.",
          ].map((step, i) => (
            <li key={step} className="grid grid-cols-[2rem_1fr]">
              <span className="u-num text-ink">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </Block>

      {permitFaqs.length > 0 ? (
        <Block title="Questions">
          <div className="border-t border-[var(--ink-hairline)]">
            {permitFaqs.map((faq) => (
              <details
                key={faq.question}
                className="group border-b border-[var(--ink-hairline)]"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-18 text-ink [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-22 leading-none text-ink-faint transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 text-16 leading-[1.7] text-ink-soft">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </Block>
      ) : null}

      <p className="mt-16 text-16 text-ink-soft">
        Ready?{" "}
        <Link
          href="/ilp/apply"
          className="text-ink underline underline-offset-4"
        >
          Apply for a permit
        </Link>
        .
      </p>
    </div>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-14">
      <h2 className="text-28">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Item({ children }: { children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[1.25rem_1fr]">
      <span aria-hidden="true" className="text-ink-faint">
        –
      </span>
      <span>{children}</span>
    </li>
  );
}

/** ["A", "B", "C"] -> "A, B and C". */
function listOf(items: string[]): string {
  return items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
