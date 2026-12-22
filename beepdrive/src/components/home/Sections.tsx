import Link from "next/link";
import type { ReactNode } from "react";
import { rupees } from "@/lib/fleet";
import { spelled, type FleetFacts } from "@/lib/fleet-facts";
import { PLACES, placeId } from "@/lib/places";
import { site, hasRealPhone, phoneHref, whatsappHref } from "@/config/site";
import { Reveal } from "@/components/Reveal";
import { Accent, ArrowDisc, Eyebrow, Heading, IconDisc, WRAP } from "./Parts";

/*
 * The homepage below the bento, one export per section.
 *
 * Every figure in here comes from `FleetFacts`. Where the fleet cannot
 * answer — no weekly rates, no bikes at all — the claim is left out rather
 * than printed as a zero or a dash.
 */

/* --- Where to go ------------------------------------------------------- */

export function Destinations() {
  const shown = PLACES.slice(0, 4);
  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div className="rounded-[var(--radius-slab)] bg-ink px-5 py-12 text-paper sm:px-10 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow dot="lime" className="text-paper/60">
              From Guwahati, on two wheels
            </Eyebrow>
            <Heading className="mt-4 max-w-2xl">
              Where the road <Accent>takes you</Accent>
            </Heading>
          </div>
          <Link
            href="/places"
            className="press text-15 inline-flex h-12 items-center rounded-full bg-paper px-6 font-medium text-ink hover:bg-[var(--color-beep)]"
          >
            All destinations
          </Link>
        </div>

        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((place, i) => (
            <li
              key={place.name}
              /* The staggered drop the layout uses, on wide screens only:
                 on a phone, a stagger is just wasted height. */
              className={i % 2 === 1 ? "lg:mt-10" : ""}
            >
              <Link
                href={`/places#${placeId(place.name)}`}
                className="group lift relative flex h-[22rem] flex-col justify-between overflow-hidden rounded-[var(--radius-card)] bg-paper/[0.06] p-5 ring-1 ring-paper/10 hover:ring-paper/25"
              >
                {place.image ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a local or API path */}
                    <img
                      src={place.image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-[var(--t-slow)] group-hover:scale-105"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-linear-to-t from-ink via-ink/40 to-transparent"
                    />
                  </>
                ) : (
                  /* No photograph: the distance, set large, is the picture. */
                  <span
                    aria-hidden="true"
                    className="display absolute top-14 -right-2 text-[6.5rem] text-paper/[0.06]"
                  >
                    {place.km}
                  </span>
                )}

                <span className="relative flex items-start justify-between gap-3">
                  <span className="tnum text-13 rounded-full bg-paper px-3 py-1 font-medium text-ink">
                    {place.km} km
                  </span>
                  {place.permit ? (
                    <span className="rounded-full bg-[var(--color-ember)] px-3 py-1 text-12 font-medium text-paper">
                      Permit needed
                    </span>
                  ) : null}
                </span>

                <span className="relative flex items-end justify-between gap-3">
                  <span>
                    <span className="text-13 block text-paper/60">
                      {place.state} · {place.hours}
                    </span>
                    <span className="display mt-1 block text-[1.9rem] leading-none">
                      {place.name}
                    </span>
                  </span>
                  <ArrowDisc />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

/* --- Ways to hire -------------------------------------------------------- */

export function Services({ facts }: { facts: FleetFacts }) {
  if (!facts.cheapest) return null;

  const scooter = facts.fromByCategory.scooter;
  const cruiser = facts.fromByCategory.cruiser;

  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div className="px-2 sm:px-4">
        <Eyebrow>Ways to hire</Eyebrow>
        <Heading className="mt-4 max-w-3xl">
          A day, a week, <Accent>or the whole season</Accent>
        </Heading>
      </div>

      <div className="mt-10 grid gap-3 lg:grid-cols-3 lg:grid-rows-[auto_auto]">
        <ServiceCard
          href="/fleet"
          tone="ink"
          className="lg:row-span-2"
          icon={<ClockIcon />}
          title="By the day"
          body="Twenty-four hours, delivered and collected. The shortest hire is four hours, for a ride round the city."
          from={facts.cheapest.pricePerDay}
          unit="day"
        />
        {facts.minWeek !== null ? (
          <ServiceCard
            href="/fleet"
            tone="sky"
            icon={<CalendarIcon />}
            title="By the week"
            body={
              facts.bestWeeklySaving
                ? `Up to ${facts.bestWeeklySaving}% less than seven day rates. Enough for Meghalaya and back.`
                : "Enough for Meghalaya and back."
            }
            from={facts.minWeek}
            unit="week"
          />
        ) : null}
        {facts.minMonth !== null ? (
          <ServiceCard
            href="/fleet"
            tone="paper"
            icon={<StackIcon />}
            title="By the month"
            body="For people working in Guwahati for a while, or riding the whole Northeast slowly."
            from={facts.minMonth}
            unit="month"
          />
        ) : null}
        <ServiceCard
          href="/how-it-works"
          tone="lime"
          className="lg:col-span-2"
          icon={<PinIcon />}
          title="Brought to you"
          body={[
            "Your door, your hotel or the airport.",
            scooter !== undefined && `Scooters from ${rupees(scooter)} a day.`,
            cruiser !== undefined &&
              `Royal Enfields from ${rupees(cruiser)} a day.`,
          ]
            .filter(Boolean)
            .join(" ")}
        />
      </div>
    </Reveal>
  );
}

function ServiceCard({
  href,
  tone,
  icon,
  title,
  body,
  from,
  unit,
  className = "",
}: {
  href: string;
  tone: "ink" | "sky" | "paper" | "lime";
  icon: ReactNode;
  title: string;
  body: string;
  from?: number;
  unit?: string;
  className?: string;
}) {
  const tones = {
    ink: {
      card: "bg-ink text-paper",
      soft: "text-paper/65",
      disc: "bg-paper/10 text-[var(--color-beep)]",
      arrow: "lime" as const,
    },
    sky: {
      card: "bg-[var(--color-sky)] text-ink",
      soft: "text-ink/70",
      disc: "bg-paper text-ink",
      arrow: "ink" as const,
    },
    paper: {
      card: "bg-paper text-ink",
      soft: "text-ink-soft",
      disc: "bg-[var(--color-canvas)] text-ink",
      arrow: "ink" as const,
    },
    lime: {
      card: "bg-[var(--color-beep)] text-ink",
      soft: "text-ink/70",
      disc: "bg-ink text-[var(--color-beep)]",
      arrow: "ink" as const,
    },
  }[tone];

  return (
    <Link
      href={href}
      className={`group lift flex min-h-[15rem] flex-col justify-between gap-8 rounded-[var(--radius-slab)] p-6 sm:p-8 ${tones.card} ${className}`}
    >
      <span className="flex items-start justify-between gap-4">
        <IconDisc className={tones.disc}>{icon}</IconDisc>
        <ArrowDisc tone={tones.arrow} />
      </span>
      <span>
        <span className="display block text-[clamp(1.75rem,3vw,2.5rem)]">
          {title}
        </span>
        <span className={`text-15 mt-2 block max-w-md ${tones.soft}`}>
          {body}
        </span>
        {from !== undefined ? (
          <span className="tnum text-15 mt-5 block">
            From{" "}
            <strong className="text-22 font-semibold">{rupees(from)}</strong>{" "}
            <span className={tones.soft}>/ {unit}</span>
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/* --- How it works -------------------------------------------------------- */

export function Steps({ facts }: { facts: FleetFacts }) {
  const steps = [
    {
      t: "Pick a bike and dates",
      d: "Day rate, deposit and kilometre allowance are on every bike's page. The total updates as you change the dates.",
      disc: "bg-[var(--color-sky)]",
    },
    {
      t: "We bring it to you",
      d: "To your door, your hotel or the airport. Licence and ID checked on the spot, helmets handed over.",
      disc: "bg-[var(--color-beep)]",
    },
    {
      t: "Ride, then hand it back",
      d: "Same fuel level, same place unless you said otherwise. The deposit comes back.",
      disc: "bg-[var(--color-ember)] text-paper",
    },
  ];

  const stats = [
    facts.models > 0 && { v: String(facts.models), l: "Models to choose from" },
    facts.machines > 0 && {
      v: String(facts.machines),
      l: "Machines in the yard",
    },
    facts.cheapest && {
      v: rupees(facts.cheapest.pricePerDay),
      l: "A day, from",
    },
    facts.minAge !== null && {
      v: `${facts.minAge}+`,
      l: "Minimum age to hire",
    },
  ].filter((s): s is { v: string; l: string } => Boolean(s));

  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div className="grid gap-10 px-2 sm:px-4 lg:grid-cols-[1fr_2fr]">
        <div>
          <Eyebrow>How it works</Eyebrow>
          <Heading className="mt-4">
            Three steps, <Accent>one is riding</Accent>
          </Heading>
          <Link
            href="/how-it-works"
            className="text-15 mt-6 inline-block font-medium underline underline-offset-4"
          >
            The full process and documents
          </Link>
        </div>

        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.t}
              className="flex flex-col rounded-[var(--radius-card)] bg-paper p-6"
            >
              <span
                aria-hidden="true"
                className={`tnum inline-flex size-12 items-center justify-center rounded-full text-16 font-semibold ${s.disc}`}
              >
                {i + 1}
              </span>
              <h3 className="mt-8 text-18 font-semibold">{s.t}</h3>
              <p className="mt-2 text-14 text-ink-soft">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>

      {stats.length > 0 ? (
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.l}
              className="border-line-strong flex flex-col-reverse rounded-[var(--radius-card)] border p-6"
            >
              <dt className="mt-1 text-14 text-ink-soft">{s.l}</dt>
              <dd className="display tnum text-[clamp(2rem,4vw,3rem)]">
                {s.v}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Reveal>
  );
}

/* --- What's included (in place of reviews) ------------------------------- */

/**
 * Where the layout puts customer reviews.
 *
 * BeepDrive has none yet, and an invented quote with a stock face is the
 * one thing on a rental site that a customer will hold against it. What it
 * does have are terms a customer can rely on, so those go in the same
 * three cards.
 */
export function Included({ facts }: { facts: FleetFacts }) {
  if (!facts.cheapest || !facts.deposit) return null;

  const helmets =
    facts.helmets !== null && facts.helmets > 0
      ? `${spelled(facts.helmets)} ${facts.helmets === 1 ? "helmet" : "helmets"} with every bike, at no charge.`
      : null;

  const km = facts.anyUnlimitedKm
    ? "Some bikes come with unlimited kilometres; the rest say their daily allowance on the page."
    : facts.km
      ? `Between ${facts.km.min} and ${facts.km.max} km a day included, depending on the bike. The excess rate is on the page too.`
      : null;

  const deposit =
    facts.deposit.min === facts.deposit.max
      ? `A refundable deposit of ${rupees(facts.deposit.min)}.`
      : `A refundable deposit of ${rupees(facts.deposit.min)} to ${rupees(facts.deposit.max)}, depending on the bike.`;

  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div className="px-2 sm:px-4">
        <Eyebrow>No small print</Eyebrow>
        <Heading className="mt-4 max-w-3xl">
          What the price <Accent>already covers</Accent>
        </Heading>
      </div>

      <div className="mt-10 grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col justify-between gap-10 rounded-[var(--radius-slab)] bg-[var(--color-beep)] p-7 sm:p-10">
          <QuoteMark />
          <div>
            <p className="display text-[clamp(1.75rem,3vw,2.6rem)] text-balance">
              The price on the page is the price you pay.
            </p>
            <p className="text-15 mt-4 max-w-md text-ink/70">
              {deposit} It comes back when the bike does, less any damage or
              missing fuel.
            </p>
          </div>
        </div>
        {helmets ? <IncludedCard title="Helmets" body={helmets} /> : null}
        {km ? <IncludedCard title="Kilometres" body={km} /> : null}
      </div>
    </Reveal>
  );
}

function IncludedCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col justify-between gap-10 rounded-[var(--radius-slab)] bg-paper p-7">
      <QuoteMark />
      <div>
        <h3 className="text-18 font-semibold">{title}</h3>
        <p className="text-15 mt-2 text-ink-soft">{body}</p>
      </div>
    </div>
  );
}

function QuoteMark() {
  return (
    <span aria-hidden="true" className="accent text-[4.5rem] leading-[0.5]">
      &ldquo;
    </span>
  );
}

/* --- FAQ ----------------------------------------------------------------- */

export function Faq({ facts }: { facts: FleetFacts }) {
  const items: { q: string; a: string }[] = [
    {
      q: "What do I need to hire a bike?",
      a: `${site.documents.join(", and ")}. ${
        facts.minAge !== null
          ? `You need to be ${facts.minAge} or older; some of the bigger bikes ask for more.`
          : ""
      }`.trim(),
    },
    facts.deposit && {
      q: "How much is the deposit, and when do I get it back?",
      a:
        facts.deposit.min === facts.deposit.max
          ? `${rupees(facts.deposit.min)}, returned when the bike comes back in the condition it went out.`
          : `Between ${rupees(facts.deposit.min)} and ${rupees(facts.deposit.max)} depending on the bike, returned when the bike comes back in the condition it went out.`,
    },
    {
      q: "Can you deliver the bike to the airport?",
      a: "Yes — to Lokpriya Gopinath Bordoloi Airport, your hotel or your door in Guwahati. Say where when you book.",
    },
    {
      q: "Is there a limit on kilometres?",
      a: facts.anyUnlimitedKm
        ? "Some bikes are unlimited. The others list how many kilometres a day are included and what each extra one costs, on the bike's own page."
        : facts.km
          ? `Each bike includes between ${facts.km.min} and ${facts.km.max} km a day. The excess charge is on the bike's own page.`
          : "Each bike's page lists its daily allowance and the excess charge.",
    },
    {
      q: "Can I ride to Arunachal Pradesh?",
      a: "Yes, with an Inner Line Permit, which you arrange before you set off. Without one you will be turned back at the checkpoint. Meghalaya and the rest of Assam need no permit.",
    },
    facts.minWeek !== null && {
      q: "Is it cheaper to hire for longer?",
      a: facts.bestWeeklySaving
        ? `Yes. Weekly rates are up to ${facts.bestWeeklySaving}% less than paying by the day, and monthly rates are lower again.`
        : "Yes — most bikes have weekly and monthly rates, shown on their pages.",
    },
  ].filter((x): x is { q: string; a: string } => Boolean(x));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };

  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div className="grid gap-10 px-2 sm:px-4 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <Eyebrow>Questions</Eyebrow>
          <Heading className="mt-4">
            Asked <Accent>before every ride</Accent>
          </Heading>
          <p className="text-15 mt-5 max-w-sm text-ink-soft">
            Something else?{" "}
            <Link href="/contact" className="underline underline-offset-4">
              Ask us
            </Link>
            , or read the{" "}
            <Link href="/terms" className="underline underline-offset-4">
              hire terms
            </Link>
            .
          </p>
        </div>

        <div className="grid gap-2">
          {items.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              className="group rounded-[var(--radius-card)] bg-paper px-6 open:pb-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-16 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-canvas)] transition-[transform,background-color] duration-[var(--t-med)] ease-[var(--ease-spring)] group-open:rotate-45 group-open:bg-[var(--color-beep)]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p className="text-15 max-w-2xl text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </Reveal>
  );
}

/* --- Close --------------------------------------------------------------- */

export function ClosingCta() {
  return (
    <Reveal as="section" className={`${WRAP} mt-24`}>
      <div
        className="relative overflow-hidden rounded-[var(--radius-slab)] bg-ink px-6 py-16 text-center text-paper sm:py-24"
        style={{
          backgroundImage:
            "radial-gradient(40rem 22rem at 50% 120%, color-mix(in oklab, var(--color-beep) 30%, transparent), transparent 70%)",
        }}
      >
        <Eyebrow dot="lime" className="justify-center text-paper/60">
          {site.city}, {site.state}
        </Eyebrow>
        <Heading className="mx-auto mt-5 max-w-3xl">
          Your bike, <Accent>outside by morning</Accent>
        </Heading>
        <p className="mx-auto mt-5 max-w-md text-16 text-paper/70">
          Pick a bike, say when, and we will have it at your door, your hotel or
          the airport.
        </p>
        <p className="mt-9 flex flex-wrap justify-center gap-3">
          <Link
            href="/fleet"
            className="press group inline-flex h-14 items-center gap-3 rounded-full bg-[var(--color-beep)] pr-2 pl-7 text-16 font-medium text-ink hover:bg-paper"
          >
            Book your ride
            <ArrowDisc tone="ink" className="size-10" />
          </Link>
          {hasRealPhone ? (
            <>
              <a
                href={whatsappHref}
                className="press inline-flex h-14 items-center rounded-full border border-paper/25 px-7 text-16 font-medium hover:bg-paper/10"
              >
                Book on WhatsApp
              </a>
              <a
                href={phoneHref}
                className="press inline-flex h-14 items-center rounded-full border border-paper/25 px-7 text-16 font-medium hover:bg-paper/10"
              >
                Call {site.contact.phone}
              </a>
            </>
          ) : (
            <Link
              href="/contact"
              className="press inline-flex h-14 items-center rounded-full border border-paper/25 px-7 text-16 font-medium hover:bg-paper/10"
            >
              Get in touch
            </Link>
          )}
        </p>
      </div>
    </Reveal>
  );
}

/* --- Icons --------------------------------------------------------------- */

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
function ClockIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  );
}
function CalendarIcon() {
  return (
    <Svg>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Svg>
  );
}
function StackIcon() {
  return (
    <Svg>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </Svg>
  );
}
function PinIcon() {
  return (
    <Svg>
      <path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </Svg>
  );
}
