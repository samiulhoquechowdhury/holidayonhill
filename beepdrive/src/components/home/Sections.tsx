import Link from "next/link";
import type { ReactNode } from "react";
import { rupees, type Category } from "@/lib/fleet";
import { spelled, type FleetFacts } from "@/lib/fleet-facts";
import { PLACES, placeId } from "@/lib/places";
import { site, hasRealPhone, phoneHref, whatsappHref } from "@/config/site";
import { SCENES, src, srcSmall } from "@/config/stock";
import { Reveal } from "@/components/Reveal";
import { Parallax } from "@/components/motion/Parallax";
import { SearchForm } from "@/components/SearchForm";
import { Accent, ArrowDisc, Eyebrow, Heading, IconDisc, WRAP } from "./Parts";

/*
 * The homepage below the hero, one export per section.
 *
 * Every figure in here comes from `FleetFacts`. Where the fleet cannot
 * answer — no weekly rates, no bikes at all — the claim is left out rather
 * than printed as a zero or a dash.
 */

/* --- The band of facts --------------------------------------------------- */

export function Marquee({ facts }: { facts: FleetFacts }) {
  const items = [
    "Delivered to your door",
    "Airport pickup & drop",
    facts.helmets ? `${spelled(facts.helmets)} helmets included` : null,
    facts.cheapest ? `From ${rupees(facts.cheapest.pricePerDay)} a day` : null,
    facts.bestWeeklySaving
      ? `Up to ${facts.bestWeeklySaving}% off by the week`
      : null,
    "Refundable deposit",
  ].filter((x): x is string => Boolean(x));

  const row = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-10 pr-10"
    >
      {items.map((item) => (
        <li
          key={item}
          className="display flex items-center gap-10 text-[clamp(1.5rem,3vw,2.5rem)] whitespace-nowrap"
        >
          {item}
          <Star />
        </li>
      ))}
    </ul>
  );

  return (
    // The tilt pokes the band's corners past the screen edge; clip sideways only.
    <div className="relative z-10 overflow-x-clip">
      <div className="-rotate-1 overflow-hidden bg-[var(--color-beep)] py-5 text-night">
        <div className="marquee flex w-max">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}

function Star() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
    </svg>
  );
}

/* --- Search ---------------------------------------------------------------- */

export function SearchDock({
  kinds,
  today,
}: {
  kinds: Category[];
  today: string;
}) {
  return (
    <section className={`${WRAP} relative z-10 mt-20`}>
      <Reveal className="border-line grid gap-8 rounded-[var(--radius-slab)] border bg-shell p-6 sm:p-10 lg:grid-cols-[0.8fr_1.6fr] lg:items-center">
        <div>
          <Eyebrow>Plan the ride</Eyebrow>
          <h2 className="display mt-4 text-[clamp(2.25rem,4vw,3.5rem)]">
            What&rsquo;s free on <Accent>your dates?</Accent>
          </h2>
        </div>
        <SearchForm compact kinds={kinds} today={today} />
      </Reveal>
    </section>
  );
}

/* --- Where to go ----------------------------------------------------------- */

export function Destinations() {
  return (
    <section className={`${WRAP} mt-32`}>
      <Reveal className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>From Guwahati, on two wheels</Eyebrow>
          <Heading className="mt-4 max-w-4xl">
            Where the road <Accent>takes you</Accent>
          </Heading>
        </div>
        <Link
          href="/places"
          className="press group border-line-strong text-15 inline-flex h-12 items-center gap-3 rounded-full border pr-1.5 pl-5 font-medium hover:border-[var(--color-beep)]"
        >
          All destinations
          <ArrowDisc className="size-9" />
        </Link>
      </Reveal>

      <ul className="border-line mt-14 border-t">
        {PLACES.map((place, i) => (
          <Reveal as="li" key={place.name} delay={i * 50}>
            <Link
              href={`/places#${placeId(place.name)}`}
              className="group border-line grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 border-b py-6 transition-colors duration-[var(--t-med)] hover:bg-paper/60 sm:grid-cols-[4rem_1fr_auto_auto] sm:gap-x-8 sm:px-4"
            >
              <span className="tnum text-15 font-[family-name:var(--font-display)] text-ink-faint">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="display text-[clamp(1.9rem,4.5vw,3.75rem)] transition-transform duration-[var(--t-slow)] ease-[var(--ease-out)] group-hover:translate-x-3">
                {place.name}
              </span>
              <span className="col-start-2 row-start-2 text-14 text-ink-soft sm:col-start-auto sm:row-start-auto sm:text-right">
                {place.state} · {place.hours}
                {place.permit ? (
                  <span className="ml-2 rounded-full bg-[var(--color-ember)]/20 px-2.5 py-0.5 text-12 font-medium text-[var(--color-flag)]">
                    Permit
                  </span>
                ) : null}
              </span>
              <span className="tnum row-span-2 flex items-center gap-4 text-18 font-semibold sm:row-span-1">
                <span className="hidden sm:inline">{place.km} km</span>
                <ArrowDisc className="size-10" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/* --- Ways to hire ---------------------------------------------------------- */

export function Services({ facts }: { facts: FleetFacts }) {
  if (!facts.cheapest) return null;

  const scooter = facts.fromByCategory.scooter;
  const cruiser = facts.fromByCategory.cruiser;

  return (
    <section className={`${WRAP} mt-36`}>
      <Reveal>
        <Eyebrow>Ways to hire</Eyebrow>
        <Heading className="mt-4 max-w-4xl">
          A day, a week, <Accent>or the season</Accent>
        </Heading>
      </Reveal>

      <div className="mt-14 grid gap-4 lg:grid-cols-3 lg:grid-rows-[auto_auto]">
        {/* The tall card carries a photograph, drifting inside its frame. */}
        <Reveal className="lg:row-span-2">
          <Link
            href="/fleet"
            className="on-dark group text-bone relative flex h-full min-h-[34rem] flex-col justify-end overflow-hidden rounded-[var(--radius-slab)] p-7 sm:p-9"
          >
            <Parallax
              speed={0.18}
              className="absolute inset-x-0 -inset-y-[12%] -z-10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local WebP */}
              <img
                src={srcSmall(SCENES.scooterCurve)}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-105"
              />
            </Parallax>
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/50 to-transparent"
            />
            <span className="absolute top-7 right-7">
              <ArrowDisc />
            </span>
            <span className="display text-[clamp(2.25rem,3.5vw,3.25rem)]">
              By the day
            </span>
            <span className="text-15 text-bone/75 mt-3 max-w-sm">
              Twenty-four hours, delivered and collected. The shortest hire is
              four hours, for a ride round the city.
            </span>
            <span className="tnum text-15 mt-6">
              From{" "}
              <strong className="text-28 font-semibold">
                {rupees(facts.cheapest.pricePerDay)}
              </strong>{" "}
              <span className="text-bone/60">/ day</span>
            </span>
          </Link>
        </Reveal>

        {facts.minWeek !== null ? (
          <ServiceCard
            href="/fleet"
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
            icon={<StackIcon />}
            title="By the month"
            body="For people working in Guwahati for a while, or riding the whole Northeast slowly."
            from={facts.minMonth}
            unit="month"
          />
        ) : null}
        <ServiceCard
          href="/how-it-works"
          lime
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
    </section>
  );
}

function ServiceCard({
  href,
  icon,
  title,
  body,
  from,
  unit,
  lime = false,
  className = "",
}: {
  href: string;
  icon: ReactNode;
  title: string;
  body: string;
  from?: number;
  unit?: string;
  lime?: boolean;
  className?: string;
}) {
  return (
    <Reveal className={className}>
      <Link
        href={href}
        className={`group lift flex h-full min-h-[16rem] flex-col justify-between gap-10 rounded-[var(--radius-slab)] p-7 sm:p-9 ${lime ? "bg-[var(--color-beep)] text-night" : "border-line hover:border-line-strong border bg-paper text-ink"}`}
      >
        <span className="flex items-start justify-between gap-4">
          <IconDisc
            className={
              lime
                ? "bg-night text-[var(--color-beep)]"
                : "bg-sunken text-[var(--color-beep-ink)]"
            }
          >
            {icon}
          </IconDisc>
          <ArrowDisc tone={lime ? "night" : "lime"} />
        </span>
        <span>
          <span className="display block text-[clamp(2rem,3vw,2.75rem)]">
            {title}
          </span>
          <span
            className={`text-15 mt-2 block max-w-md ${lime ? "text-night/70" : "text-ink-soft"}`}
          >
            {body}
          </span>
          {from !== undefined ? (
            <span className="tnum text-15 mt-5 block">
              From{" "}
              <strong className="text-22 font-semibold">{rupees(from)}</strong>{" "}
              <span className={lime ? "text-night/60" : "text-ink-soft"}>
                / {unit}
              </span>
            </span>
          ) : null}
        </span>
      </Link>
    </Reveal>
  );
}

/* --- How it works: cards that stack as you scroll ----------------------- */

export function Steps({ facts }: { facts: FleetFacts }) {
  const steps = [
    {
      t: "Pick a bike and dates",
      d: "Day rate, deposit and kilometre allowance are on every bike's page. The total updates as you change the dates.",
      photo: SCENES.tank,
    },
    {
      t: "We bring it to you",
      d: "To your door, your hotel or the airport. Licence and ID checked on the spot, helmets handed over.",
      photo: SCENES.dusk,
    },
    {
      t: "Ride, then hand it back",
      d: "Same fuel level, same place unless you said otherwise. The deposit comes back.",
      photo: SCENES.highPass,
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
    <section className={`${WRAP} mt-36`}>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Eyebrow>How it works</Eyebrow>
          <Heading className="mt-4">
            Three steps. <Accent>One is riding.</Accent>
          </Heading>
          <Link
            href="/how-it-works"
            className="text-15 mt-8 inline-flex items-center gap-2 font-medium text-[var(--color-beep-ink)] underline-offset-4 hover:underline"
          >
            The full process and documents →
          </Link>

          {stats.length > 0 ? (
            <dl className="border-line mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-t pt-8">
              {stats.map((s) => (
                <div key={s.l} className="flex flex-col-reverse">
                  <dt className="text-13 mt-1 text-ink-soft">{s.l}</dt>
                  <dd className="display tnum text-[clamp(2.25rem,4vw,3.25rem)]">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        {/* Each card sticks a little lower than the last, so they pile up. */}
        <ol className="grid gap-6">
          {steps.map((s, i) => (
            <li
              key={s.t}
              className="border-line sticky overflow-hidden rounded-[var(--radius-slab)] border bg-paper shadow-[0_-24px_60px_-34px_rgb(16_24_20/0.3)] sm:h-[21rem]"
              style={{ top: `${7 + i * 1.5}rem` }}
            >
              <div className="grid h-full sm:grid-cols-[1fr_1.1fr]">
                <div className="flex flex-col justify-between gap-12 p-7 sm:p-9">
                  <span
                    aria-hidden="true"
                    className="display tnum text-[4.5rem] text-[var(--color-beep-ink)]"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="display text-[2rem]">{s.t}</h3>
                    <p className="text-15 mt-3 text-ink-soft">{s.d}</p>
                  </div>
                </div>
                <div className="relative min-h-56 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local WebP */}
                  <img
                    src={srcSmall(s.photo)}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover"
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --- What's included (in place of reviews) ------------------------------- */

/**
 * Where a rental site usually puts reviews. BeepDrive has none yet, and an
 * invented quote is the one thing a customer will hold against it, so this
 * shows the terms they can rely on instead.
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
    <section className={`${WRAP} mt-36`}>
      <Reveal>
        <Eyebrow>No small print</Eyebrow>
        <Heading className="mt-4 max-w-4xl">
          What the price <Accent>already covers</Accent>
        </Heading>
      </Reveal>

      <div className="mt-14 grid gap-4 lg:grid-cols-[1.5fr_1fr_1fr]">
        <Reveal className="flex flex-col justify-between gap-12 rounded-[var(--radius-slab)] bg-[var(--color-beep)] p-8 text-night sm:p-11">
          <span aria-hidden="true" className="accent text-[5rem] leading-[0.5]">
            &ldquo;
          </span>
          <div>
            <p className="display text-[clamp(2rem,3.4vw,3rem)] text-balance">
              The price on the page is the price you pay.
            </p>
            <p className="text-15 mt-4 max-w-md text-night/70">
              {deposit} It comes back when the bike does, less any damage or
              missing fuel.
            </p>
          </div>
        </Reveal>
        {helmets ? (
          <IncludedCard title="Helmets" body={helmets} delay={80} />
        ) : null}
        {km ? <IncludedCard title="Kilometres" body={km} delay={160} /> : null}
      </div>
    </section>
  );
}

function IncludedCard({
  title,
  body,
  delay,
}: {
  title: string;
  body: string;
  delay: number;
}) {
  return (
    <Reveal
      delay={delay}
      className="border-line flex flex-col justify-between gap-12 rounded-[var(--radius-slab)] border bg-paper p-8"
    >
      <span
        aria-hidden="true"
        className="accent text-[5rem] leading-[0.5] text-[var(--color-beep-ink)]"
      >
        &ldquo;
      </span>
      <div>
        <h3 className="display text-[1.75rem]">{title}</h3>
        <p className="text-15 mt-2 text-ink-soft">{body}</p>
      </div>
    </Reveal>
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
    <section className={`${WRAP} mt-36`}>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <Eyebrow>Questions</Eyebrow>
          <Heading className="mt-4">
            Asked <Accent>before every ride</Accent>
          </Heading>
          <p className="text-15 mt-6 max-w-sm text-ink-soft">
            Something else?{" "}
            <Link
              href="/contact"
              className="text-ink underline underline-offset-4"
            >
              Ask us
            </Link>
            , or read the{" "}
            <Link
              href="/terms"
              className="text-ink underline underline-offset-4"
            >
              hire terms
            </Link>
            .
          </p>
        </Reveal>

        <div className="border-line border-t">
          {items.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              className="group border-line border-b open:pb-7"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-18 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="border-line-strong inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,color,border-color] duration-[var(--t-med)] ease-[var(--ease-spring)] group-open:rotate-45 group-open:border-[var(--color-beep)] group-open:bg-[var(--color-beep)] group-open:text-night"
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
              <p className="max-w-2xl text-16 text-ink-soft">{item.a}</p>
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
    </section>
  );
}

/* --- Close --------------------------------------------------------------- */

export function ClosingCta() {
  return (
    <section className={`${WRAP} mt-36`}>
      <div className="on-dark text-bone relative isolate overflow-hidden rounded-[var(--radius-slab)] px-6 py-24 text-center sm:py-36">
        <Parallax
          speed={0.3}
          scale={[1.25, 1.05]}
          className="absolute inset-x-0 -inset-y-[20%] -z-10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local WebP */}
          <img
            src={src(SCENES.sunset)}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        </Parallax>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-night/60"
          style={{
            backgroundImage:
              "radial-gradient(50rem 26rem at 50% 120%, color-mix(in oklab, var(--color-beep) 28%, transparent), transparent 70%)",
          }}
        />

        <Reveal>
          <Eyebrow className="text-bone/70 justify-center">
            {site.city}, {site.state}
          </Eyebrow>
          <Heading className="mx-auto mt-6 max-w-4xl">
            Your bike, <Accent>outside by morning</Accent>
          </Heading>
          <p className="text-bone/80 mx-auto mt-6 max-w-md text-18">
            Pick a bike, say when, and we will have it at your door, your hotel
            or the airport.
          </p>
          <p className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/fleet"
              className="press group inline-flex h-16 items-center gap-4 rounded-full bg-[var(--color-beep)] pr-2 pl-7 text-18 font-semibold text-night hover:bg-ink hover:text-paper"
            >
              Book your ride
              <ArrowDisc tone="night" className="size-12" />
            </Link>
            {hasRealPhone ? (
              <>
                <a
                  href={whatsappHref}
                  className="press glass hover:bg-bone/15 inline-flex h-16 items-center rounded-full px-7 text-18 font-medium"
                >
                  Book on WhatsApp
                </a>
                <a
                  href={phoneHref}
                  className="press glass hover:bg-bone/15 inline-flex h-16 items-center rounded-full px-7 text-18 font-medium"
                >
                  Call {site.contact.phone}
                </a>
              </>
            ) : (
              <Link
                href="/contact"
                className="press glass hover:bg-bone/15 inline-flex h-16 items-center rounded-full px-7 text-18 font-medium"
              >
                Get in touch
              </Link>
            )}
          </p>
        </Reveal>
      </div>
    </section>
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
