"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormStatus } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  bookRental,
  checkWindow,
  type BookResult,
  type WindowCheck,
} from "@/app/book-actions";
import { categoryLabel, rupees, type Bike } from "@/lib/fleet";
import { estimate, chargedDays } from "@/lib/quote";
import { friendlyWhen } from "@/lib/availability";
import { istToday } from "@/lib/dates";
import { site } from "@/config/site";

/**
 * Hiring one bike, in four short steps.
 *
 * ## Why steps, on a form this size
 *
 * Eleven fields on one screen is a wall on a phone, and the first question —
 * is it free for my dates? — decides whether the other ten are worth filling
 * in. So the dates come first and are checked against the fleet live, before
 * anybody types a name. Where, who, and a last look follow.
 *
 * ## Where the values live
 *
 * Every answer is held in state and posted as hidden inputs, so a step can
 * leave the screen (and animate out) without its fields leaving the form.
 * The visible controls carry no `name`; native validation still runs on
 * them, one step at a time.
 *
 * ## The dock
 *
 * The running total and the one button that moves things on sit in a dock at
 * the bottom: full width on a phone, where the thumb is, and a floating bar
 * on a wide screen. It never scrolls away, so the price and the next step are
 * always one glance and one tap from wherever somebody is on the page.
 */

type Photo = { src: string; alt: string; focus: string } | null;

const STEPS = [
  { key: "when", label: "When" },
  { key: "where", label: "Where" },
  { key: "you", label: "You" },
  { key: "confirm", label: "Confirm" },
] as const;

const TIMES = Array.from(
  { length: 14 },
  (_, i) => `${String(7 + i).padStart(2, "0")}:00`,
);

const PRESETS: { label: string; hours: number }[] = [
  { label: "4 hours", hours: 4 },
  { label: "1 day", hours: 24 },
  { label: "2 days", hours: 48 },
  { label: "3 days", hours: 72 },
  { label: "1 week", hours: 168 },
  { label: "1 month", hours: 720 },
];

const PICKUPS = [
  {
    key: "airport",
    title: "Guwahati airport",
    body: "LGBI arrivals — we meet your flight",
    value: "Guwahati airport (LGBI), arrivals",
  },
  {
    key: "station",
    title: "Guwahati railway station",
    body: "Paltan Bazaar side, main entrance",
    value: "Guwahati railway station, Paltan Bazaar entrance",
  },
  {
    key: "address",
    title: "Your hotel or an address",
    body: `Anywhere in ${site.city}`,
    value: "",
  },
] as const;
type PickupKey = (typeof PICKUPS)[number]["key"];

/* --- India-time arithmetic ------------------------------------------- */

const IST = 330 * 60_000;
const toMs = (date: string, time: string) =>
  Date.parse(`${date}T${time}:00+05:30`);
function fromMs(ms: number): { date: string; time: string } {
  const iso = new Date(ms + IST).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}
function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function timeLabel(t: string): string {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === "00" ? `${h12} ${suffix}` : `${h12}:${m} ${suffix}`;
}
function dayParts(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    weekday: d.toLocaleDateString("en-IN", {
      weekday: "short",
      timeZone: "UTC",
    }),
    day: d.getUTCDate(),
    month: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
  };
}
function longDate(date: string, time: string): string {
  const { weekday, day, month } = dayParts(date);
  return `${weekday} ${day} ${month}, ${timeLabel(time)}`;
}

/* ===================================================================== */

export function BookingFlow({
  bike,
  photo,
  initial,
  first,
}: {
  bike: Bike;
  photo: Photo;
  initial?: { from: string; to: string } | null;
  /** The earliest collection we can promise, worked out on the server. */
  first: { date: string; time: string };
}) {
  const reduce = useReducedMotion();
  const [state, formAction] = useActionState<BookResult, FormData>(
    bookRental,
    null,
  );

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const stepRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  /* --- When ---------------------------------------------------------- */
  const today = istToday();
  /*
   * Searched dates when there are some; otherwise the first slot we can
   * promise, for a day. A searched day that is today starts at that slot too,
   * not at a nine o'clock that has already gone.
   */
  const startOn =
    initial && initial.from > first.date ? initial.from : first.date;
  const startAt = initial && initial.from > first.date ? "09:00" : first.time;
  const [startDate, setStartDate] = useState(startOn);
  const [startTime, setStartTime] = useState(startAt);
  const defaultEnd = fromMs(toMs(startOn, startAt) + 86_400_000);
  const [endDate, setEndDate] = useState(
    initial && initial.to > startOn ? initial.to : defaultEnd.date,
  );
  const [endTime, setEndTime] = useState(
    initial && initial.to > startOn ? "18:00" : defaultEnd.time,
  );

  const fromAt = toMs(startDate, startTime);
  const toAt = toMs(endDate, endTime);
  const hours = (toAt - fromAt) / 3_600_000;

  /* Hydration-safe "now": read after mount, so server and client agree. */
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const windowError: string | null = !Number.isFinite(hours)
    ? "Pick a collection and a return."
    : now !== null && fromAt < now - 15 * 60_000
      ? "That collection time has already gone — pick a later one."
      : hours <= 0
        ? "The return has to be after the collection."
        : hours < 4
          ? "The shortest hire is four hours."
          : hours > 24 * 90
            ? "For more than ninety days, talk to us about a long-term rate."
            : null;

  /** Move the collection and keep the length of the hire the same. */
  const moveStart = (date: string, time: string) => {
    const length =
      Number.isFinite(hours) && hours >= 4 ? toAt - fromAt : 86_400_000;
    setStartDate(date);
    setStartTime(time);
    const end = fromMs(toMs(date, time) + length);
    setEndDate(end.date);
    setEndTime(end.time);
  };

  const applyPreset = (h: number) => {
    const end = fromMs(fromAt + h * 3_600_000);
    setEndDate(end.date);
    setEndTime(end.time);
  };

  /* --- Live check ---------------------------------------------------- */
  const [check, setCheck] = useState<
    | { status: "idle" | "loading" }
    | { status: "done"; key: string; result: WindowCheck }
  >({ status: "idle" });
  const startsAt = `${startDate}T${startTime}:00+05:30`;
  const endsAt = `${endDate}T${endTime}:00+05:30`;
  const windowKey = `${startsAt}|${endsAt}`;
  const latest = useRef("");

  useEffect(() => {
    if (windowError) return;
    latest.current = windowKey;
    setCheck({ status: "loading" });
    const timer = setTimeout(async () => {
      const result = await checkWindow(bike.slug, startsAt, endsAt);
      /* A slower answer for dates since changed is not this answer. */
      if (latest.current === windowKey) {
        setCheck({ status: "done", key: windowKey, result });
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [bike.slug, startsAt, endsAt, windowKey, windowError]);

  const live =
    check.status === "done" && check.key === windowKey && !windowError
      ? check.result
      : null;
  const unavailable = live?.ok === true && live.unitsAvailable === 0;

  const days = windowError ? null : chargedDays(fromAt, toAt);
  const total =
    live?.ok === true
      ? live.total
      : days !== null
        ? estimate(bike, days)
        : null;

  /* --- Where --------------------------------------------------------- */
  const [pickup, setPickup] = useState<PickupKey>("address");
  const [address, setAddress] = useState("");
  const [sameDrop, setSameDrop] = useState(true);
  const [dropAddress, setDropAddress] = useState("");
  const pickupLocation =
    pickup === "address"
      ? address.trim()
      : PICKUPS.find((p) => p.key === pickup)!.value;

  /* --- You ----------------------------------------------------------- */
  const [rider, setRider] = useState({
    riderName: "",
    riderPhone: "",
    riderEmail: "",
    licenceNumber: "",
    riderNotes: "",
  });
  const setField =
    (key: keyof typeof rider) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setRider((r) => ({ ...r, [key]: e.target.value }));

  /* --- Moving between steps ----------------------------------------- */
  const go = useCallback(
    (next: number) => {
      setDir(next > step ? 1 : -1);
      setStep(next);
      setDetailsOpen(false);
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    },
    [step, reduce],
  );

  /*
   * Focus the new step's heading, so a screen reader hears where it is —
   * on a change of step only, not when the page first opens.
   */
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  /* A refusal from the server goes back to the step with the bad field. */
  useEffect(() => {
    if (!state || state.ok) return;
    const f = state.field ?? "";
    const target = ["startDate", "endDate", "startsAt", "endsAt"].includes(f)
      ? 0
      : ["pickupLocation", "dropLocation"].includes(f)
        ? 1
        : f.startsWith("rider") || f === "licenceNumber"
          ? 2
          : 3;
    setDir(-1);
    setStep(target);
  }, [state]);

  const canContinue =
    step === 0 ? !windowError && !unavailable && check.status !== "idle" : true;

  const next = () => {
    if (step === 0 && !canContinue) return;
    /* Native validation, for this step's fields only. */
    const fields = stepRef.current?.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement
    >("input, textarea");
    for (const field of fields ?? []) {
      if (!field.checkValidity()) {
        field.reportValidity();
        field.focus();
        return;
      }
    }
    go(Math.min(step + 1, STEPS.length - 1));
  };

  /* Enter in a field moves on rather than submitting half a booking. */
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (
      e.key === "Enter" &&
      step < STEPS.length - 1 &&
      e.target instanceof HTMLInputElement
    ) {
      e.preventDefault();
      next();
    }
  };

  const serverError = state && !state.ok ? state.error : null;

  const slide = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: dir * 36 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: dir * -24 },
      };

  return (
    <form action={formAction} onKeyDown={onKeyDown} noValidate={false}>
      {/* What is posted. The visible controls have no names. */}
      <input type="hidden" name="bikeSlug" value={bike.slug} />
      <input type="hidden" name="startDate" value={startDate} />
      <input type="hidden" name="startTime" value={startTime} />
      <input type="hidden" name="endDate" value={endDate} />
      <input type="hidden" name="endTime" value={endTime} />
      <input type="hidden" name="pickupLocation" value={pickupLocation} />
      <input
        type="hidden"
        name="dropLocation"
        value={sameDrop ? "" : dropAddress.trim()}
      />
      {Object.entries(rider).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-48 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pt-10 lg:pb-40">
        <div className="min-w-0">
          <BikeStrip bike={bike} photo={photo} />
          <Progress step={step} onJump={(i) => i < step && go(i)} />

          <div ref={stepRef} className="relative mt-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.section
                key={step}
                {...slide}
                transition={{ type: "spring", stiffness: 380, damping: 36 }}
                aria-labelledby="step-heading"
              >
                <StepHeading ref={headingRef} step={step} />

                {serverError ? (
                  <p
                    role="alert"
                    className="mt-5 rounded-2xl border border-[var(--color-flag)] bg-[var(--color-flag-wash)] px-4 py-3 text-14"
                  >
                    {serverError}
                  </p>
                ) : null}

                {step === 0 ? (
                  <WhenStep
                    today={today}
                    first={first}
                    startDate={startDate}
                    startTime={startTime}
                    endDate={endDate}
                    endTime={endTime}
                    hours={hours}
                    onStart={moveStart}
                    onEndDate={setEndDate}
                    onEndTime={setEndTime}
                    onPreset={applyPreset}
                    windowError={windowError}
                    loading={check.status === "loading"}
                    live={live}
                    onUseNext={(iso) => {
                      const at = fromMs(Date.parse(iso));
                      moveStart(at.date, at.time);
                    }}
                  />
                ) : null}

                {step === 1 ? (
                  <WhereStep
                    pickup={pickup}
                    setPickup={setPickup}
                    address={address}
                    setAddress={setAddress}
                    sameDrop={sameDrop}
                    setSameDrop={setSameDrop}
                    dropAddress={dropAddress}
                    setDropAddress={setDropAddress}
                  />
                ) : null}

                {step === 2 ? (
                  <YouStep rider={rider} setField={setField} bike={bike} />
                ) : null}

                {step === 3 ? (
                  <ReviewStep
                    bike={bike}
                    when={`${longDate(startDate, startTime)} → ${longDate(endDate, endTime)}`}
                    days={days}
                    where={pickupLocation}
                    drop={sameDrop ? null : dropAddress.trim()}
                    rider={rider}
                    total={total}
                    onEdit={go}
                  />
                ) : null}
              </motion.section>
            </AnimatePresence>
          </div>
        </div>

        {/* Wide screens: the summary stays beside the steps. */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <Summary
              bike={bike}
              photo={photo}
              when={
                windowError
                  ? null
                  : {
                      from: longDate(startDate, startTime),
                      to: longDate(endDate, endTime),
                    }
              }
              days={days}
              total={total}
              confirmed={live?.ok === true}
            />
          </div>
        </aside>
      </div>

      <Dock
        step={step}
        total={total}
        days={days}
        deposit={bike.deposit}
        pricing={check.status === "loading"}
        canContinue={canContinue}
        unavailable={unavailable}
        onBack={() => go(step - 1)}
        onNext={next}
        detailsOpen={detailsOpen}
        onToggleDetails={() => setDetailsOpen((o) => !o)}
        details={
          <Summary
            bike={bike}
            photo={null}
            when={
              windowError
                ? null
                : {
                    from: longDate(startDate, startTime),
                    to: longDate(endDate, endTime),
                  }
            }
            days={days}
            total={total}
            confirmed={live?.ok === true}
            compact
          />
        }
      />
    </form>
  );
}

/* ===================================================================== */
/* Furniture                                                              */
/* ===================================================================== */

function BikeStrip({ bike, photo }: { bike: Bike; photo: Photo }) {
  return (
    <div className="border-line flex items-center gap-4 rounded-2xl border bg-paper p-3 lg:hidden">
      {photo ? (
        /* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */
        <img
          src={photo.src}
          alt=""
          className="size-16 shrink-0 rounded-xl object-cover"
          style={{ objectPosition: photo.focus }}
        />
      ) : null}
      <div className="min-w-0">
        <p className="text-12 text-ink-faint">{categoryLabel(bike.category)}</p>
        <p className="display truncate text-[1.35rem] leading-tight">
          {bike.name}
        </p>
        <p className="text-13 tnum text-ink-soft">
          {rupees(bike.pricePerDay)} a day · {rupees(bike.deposit)} deposit
        </p>
      </div>
    </div>
  );
}

function Progress({
  step,
  onJump,
}: {
  step: number;
  onJump: (i: number) => void;
}) {
  return (
    <nav aria-label="Booking steps" className="mt-6 lg:mt-0">
      <p className="text-12 tracking-[0.14em] text-ink-faint uppercase">
        Step {step + 1} of {STEPS.length}
      </p>
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => {
          const done = i < step;
          const here = i === step;
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => onJump(i)}
                disabled={!done}
                aria-current={here ? "step" : undefined}
                className="group w-full text-left disabled:cursor-default"
              >
                <span className="bg-sunken block h-1.5 overflow-hidden rounded-full">
                  <span
                    className={`block h-full rounded-full bg-[var(--color-beep)] transition-[width] duration-500 ease-[var(--ease-out)] ${
                      done ? "w-full" : here ? "w-1/2" : "w-0"
                    }`}
                  />
                </span>
                <span
                  className={`text-13 mt-2 block ${
                    here
                      ? "font-medium text-ink"
                      : done
                        ? "text-ink-soft group-hover:text-ink"
                        : "text-ink-faint"
                  }`}
                >
                  {done ? "✓ " : ""}
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const HEADINGS = [
  {
    title: "When do you need it?",
    sub: "Pick up and drop off. We check the bike is free as you choose.",
  },
  {
    title: "Where shall we bring it?",
    sub: "We deliver it to you — no depot to find.",
  },
  {
    title: "Who is riding?",
    sub: "So we can call to confirm. Nothing is charged online.",
  },
  {
    title: "Check, then confirm",
    sub: "Booking holds the bike. You pay on collection.",
  },
];

function StepHeading({
  step,
  ref,
}: {
  step: number;
  ref: React.Ref<HTMLHeadingElement>;
}) {
  const h = HEADINGS[step]!;
  return (
    <div>
      <h1
        id="step-heading"
        ref={ref}
        tabIndex={-1}
        className="display text-[clamp(2.1rem,6vw,3.4rem)] leading-[0.98] outline-none focus-visible:outline-none"
      >
        {h.title}
      </h1>
      <p className="text-15 mt-3 text-ink-soft">{h.sub}</p>
    </div>
  );
}

/* ===================================================================== */
/* Step 1 — when                                                          */
/* ===================================================================== */

function WhenStep(props: {
  today: string;
  first: { date: string; time: string };
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  hours: number;
  onStart: (date: string, time: string) => void;
  onEndDate: (d: string) => void;
  onEndTime: (t: string) => void;
  onPreset: (h: number) => void;
  windowError: string | null;
  loading: boolean;
  live: WindowCheck | null;
  onUseNext: (iso: string) => void;
}) {
  const {
    today,
    first,
    startDate,
    startTime,
    endDate,
    endTime,
    hours,
    onStart,
    onEndDate,
    onEndTime,
    onPreset,
  } = props;

  return (
    <div className="mt-8 grid gap-8">
      <Group label="Collect">
        <DayStrip
          from={today}
          value={startDate}
          onChange={(d) => onStart(d, startTime)}
          label="Collection day"
        />
        <TimeStrip
          value={startTime}
          onChange={(t) => onStart(startDate, t)}
          label="Collection time"
          earliest={startDate === first.date ? first.time : undefined}
        />
      </Group>

      <Group label="How long">
        <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {PRESETS.map((p) => (
            <Chip
              key={p.label}
              active={Math.abs(hours - p.hours) < 0.01}
              onClick={() => onPreset(p.hours)}
            >
              {p.label}
            </Chip>
          ))}
        </div>
      </Group>

      <Group label="Bring back">
        <DayStrip
          from={startDate}
          value={endDate}
          onChange={onEndDate}
          label="Return day"
        />
        <TimeStrip value={endTime} onChange={onEndTime} label="Return time" />
      </Group>

      <WindowStatus {...props} />
    </div>
  );
}

function WindowStatus({
  windowError,
  loading,
  live,
  onUseNext,
}: {
  windowError: string | null;
  loading: boolean;
  live: WindowCheck | null;
  onUseNext: (iso: string) => void;
}) {
  let body: React.ReactNode;
  let tone: "ok" | "warn" | "wait" = "wait";

  if (windowError) {
    tone = "warn";
    body = windowError;
  } else if (loading || !live) {
    body = (
      <span className="inline-flex items-center gap-2">
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        Checking the bike is free…
      </span>
    );
  } else if (!live.ok) {
    tone = "warn";
    body = `${live.error} You can still carry on — we confirm by phone.`;
  } else if (live.unitsAvailable > 0) {
    tone = "ok";
    body = (
      <>
        <strong className="font-semibold">Free for your dates.</strong>{" "}
        {live.unitsTotal > 1 && live.unitsAvailable === 1
          ? "It is the last one — book now to hold it."
          : "Booking holds it for you."}
      </>
    );
  } else {
    tone = "warn";
    body = (
      <>
        <strong className="font-semibold">
          {live.reason && live.reason !== "booked"
            ? "Off the road for those dates."
            : "Already booked for those dates."}
        </strong>{" "}
        {live.nextFreeAt ? (
          <>
            Next free from {friendlyWhen(live.nextFreeAt)}.{" "}
            <button
              type="button"
              onClick={() => onUseNext(live.nextFreeAt!)}
              className="font-medium text-[var(--color-beep-ink)] underline underline-offset-4"
            >
              Use that date
            </button>
          </>
        ) : (
          <>
            Not back yet.{" "}
            <Link
              href="/fleet"
              className="font-medium text-[var(--color-beep-ink)] underline underline-offset-4"
            >
              See another bike
            </Link>
          </>
        )}
      </>
    );
  }

  return (
    <p
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3.5 text-14 ${
        tone === "ok"
          ? "border-[color-mix(in_oklab,var(--color-beep)_45%,transparent)] bg-[var(--color-beep-wash)]"
          : tone === "warn"
            ? "border-[var(--color-flag)] bg-[var(--color-flag-wash)]"
            : "border-line bg-sunken text-ink-soft"
      }`}
    >
      {body}
    </p>
  );
}

function Group({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-3 text-12 font-medium tracking-[0.14em] text-ink-faint uppercase">
        {label}
      </legend>
      {children}
    </fieldset>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press h-11 shrink-0 rounded-full border px-4 text-14 font-medium transition-colors ${
        active
          ? "border-transparent bg-[var(--color-beep)] text-night"
          : "border-line hover:border-line-strong bg-paper text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/** Three weeks of days to tap, and a calendar for anything further. */
function DayStrip({
  from,
  value,
  onChange,
  label,
}: {
  from: string;
  value: string;
  onChange: (d: string) => void;
  label: string;
}) {
  const days = useMemo(
    () => Array.from({ length: 21 }, (_, i) => addDays(from, i)),
    [from],
  );
  const listRef = useRef<HTMLDivElement>(null);
  const today = istToday();

  /*
   * Keep the chosen day in view when it changes from elsewhere. The strip is
   * scrolled sideways by hand: `scrollIntoView` would move the page too.
   */
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>("[aria-checked='true']");
    if (!list || !el) return;
    const left = el.offsetLeft - list.offsetLeft;
    if (
      left < list.scrollLeft ||
      left + el.offsetWidth > list.scrollLeft + list.clientWidth
    ) {
      list.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
    }
  }, [value]);

  const outside = !days.includes(value);

  return (
    <div className="grid gap-3">
      <div
        ref={listRef}
        role="radiogroup"
        aria-label={label}
        className="-mx-4 flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
      >
        {days.map((d) => {
          const p = dayParts(d);
          const on = d === value;
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${p.weekday} ${p.day} ${p.month}`}
              onClick={() => onChange(d)}
              className={`press flex h-[4.6rem] w-[3.9rem] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border transition-colors ${
                on
                  ? "border-transparent bg-[var(--color-beep)] text-night"
                  : "border-line hover:border-line-strong bg-paper text-ink"
              }`}
            >
              <span
                className={`text-[0.68rem] font-medium tracking-[0.08em] uppercase ${on ? "text-night/70" : "text-ink-faint"}`}
              >
                {d === today
                  ? "Today"
                  : d === addDays(today, 1)
                    ? "Tmrw"
                    : p.weekday}
              </span>
              <span className="tnum text-20 leading-tight font-semibold">
                {p.day}
              </span>
              <span
                className={`text-[0.68rem] ${on ? "text-night/70" : "text-ink-faint"}`}
              >
                {p.month}
              </span>
            </button>
          );
        })}
      </div>
      <label className="text-13 inline-flex w-fit items-center gap-2 text-ink-soft">
        <span>Another date</span>
        <input
          type="date"
          min={from}
          value={outside ? value : ""}
          onChange={(e) =>
            e.currentTarget.value && onChange(e.currentTarget.value)
          }
          aria-label={`${label}, from a calendar`}
          className="border-line h-10 rounded-xl border bg-paper px-3 text-14 text-ink"
        />
      </label>
    </div>
  );
}

function TimeStrip({
  value,
  onChange,
  label,
  earliest,
}: {
  value: string;
  onChange: (t: string) => void;
  label: string;
  /** Times before this have gone, today. */
  earliest?: string;
}) {
  const times = TIMES.includes(value) ? TIMES : [...TIMES, value].sort();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {times.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={t === value}
          disabled={earliest !== undefined && t < earliest}
          onClick={() => onChange(t)}
          className={`press tnum text-13 h-10 shrink-0 rounded-full border px-3.5 font-medium transition-colors disabled:pointer-events-none disabled:line-through disabled:opacity-30 ${
            t === value
              ? "border-transparent bg-ink text-paper"
              : "border-line hover:border-line-strong bg-paper text-ink-soft hover:text-ink"
          }`}
        >
          {timeLabel(t)}
        </button>
      ))}
    </div>
  );
}

/* ===================================================================== */
/* Step 2 — where                                                         */
/* ===================================================================== */

function WhereStep(props: {
  pickup: PickupKey;
  setPickup: (k: PickupKey) => void;
  address: string;
  setAddress: (s: string) => void;
  sameDrop: boolean;
  setSameDrop: (b: boolean) => void;
  dropAddress: string;
  setDropAddress: (s: string) => void;
}) {
  return (
    <div className="mt-8 grid gap-8">
      <Group label="Pick up from">
        <div
          role="radiogroup"
          aria-label="Pick-up place"
          className="grid gap-2.5"
        >
          {PICKUPS.map((p) => {
            const on = props.pickup === p.key;
            return (
              <button
                key={p.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => props.setPickup(p.key)}
                className={`press flex items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${
                  on
                    ? "border-[var(--color-beep)] bg-[var(--color-beep-wash)]"
                    : "border-line hover:border-line-strong bg-paper"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-[var(--color-beep)]" : "border-line-strong"}`}
                >
                  {on ? (
                    <span className="size-2.5 rounded-full bg-[var(--color-beep)]" />
                  ) : null}
                </span>
                <span>
                  <span className="block text-16 font-medium">{p.title}</span>
                  <span className="text-13 block text-ink-soft">{p.body}</span>
                </span>
              </button>
            );
          })}
        </div>

        {props.pickup === "address" ? (
          <Input
            id="pickup-address"
            label="Hotel name or address"
            value={props.address}
            onChange={(e) => props.setAddress(e.target.value)}
            required
            minLength={2}
            autoComplete="street-address"
            placeholder="e.g. Hotel Kiranshree, GS Road"
          />
        ) : null}
      </Group>

      <Group label="Drop off">
        <label className="press border-line flex cursor-pointer items-center justify-between gap-4 rounded-2xl border bg-paper p-4">
          <span>
            <span className="block text-16 font-medium">
              Collect it from the same place
            </span>
            <span className="text-13 block text-ink-soft">
              We pick it up where we dropped it
            </span>
          </span>
          <Toggle
            checked={props.sameDrop}
            onChange={props.setSameDrop}
            label="Collect from the same place"
          />
        </label>
        {props.sameDrop ? null : (
          <Input
            id="drop-address"
            label="Where should we collect it?"
            value={props.dropAddress}
            onChange={(e) => props.setDropAddress(e.target.value)}
            required
            minLength={2}
            placeholder="Hotel, address, or the airport"
          />
        )}
      </Group>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (b: boolean) => void;
  label: string;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="bg-sunken border-line-strong h-7 w-12 rounded-full border transition-colors peer-checked:border-transparent peer-checked:bg-[var(--color-beep)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-beep)]"
      />
      <span
        aria-hidden="true"
        className="bg-bone absolute top-1 left-1 size-5 rounded-full shadow transition-transform duration-200 peer-checked:translate-x-5 peer-checked:bg-night"
      />
    </span>
  );
}

/* ===================================================================== */
/* Step 3 — you                                                           */
/* ===================================================================== */

function YouStep({
  rider,
  setField,
  bike,
}: {
  rider: Record<
    "riderName" | "riderPhone" | "riderEmail" | "licenceNumber" | "riderNotes",
    string
  >;
  setField: (
    key:
      | "riderName"
      | "riderPhone"
      | "riderEmail"
      | "licenceNumber"
      | "riderNotes",
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  bike: Bike;
}) {
  return (
    <div className="mt-8 grid gap-5">
      <Input
        id="rider-name"
        label="Your name"
        value={rider.riderName}
        onChange={setField("riderName")}
        required
        minLength={2}
        autoComplete="name"
        placeholder="As on your licence"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="rider-phone"
          label="Phone"
          type="tel"
          inputMode="tel"
          value={rider.riderPhone}
          onChange={setField("riderPhone")}
          required
          minLength={10}
          pattern={String.raw`[0-9+ \-\(\)]{10,20}`}
          title="A phone number we can call, with at least ten digits"
          autoComplete="tel"
          placeholder="+91 98xxx xxxxx"
          hint="We call this to confirm. WhatsApp works too."
        />
        <Input
          id="rider-email"
          label="Email"
          type="email"
          inputMode="email"
          value={rider.riderEmail}
          onChange={setField("riderEmail")}
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>
      <Input
        id="rider-licence"
        label="Driving licence number"
        optional
        value={rider.licenceNumber}
        onChange={setField("licenceNumber")}
        minLength={4}
        autoCapitalize="characters"
        placeholder="AS01 20190012345"
        hint={`We check the licence itself when you collect. You must be at least ${bike.minimumAge}.`}
      />
      <div>
        <label htmlFor="rider-notes" className="text-14 font-medium">
          Anything we should know?{" "}
          <span className="font-normal text-ink-faint">Optional</span>
        </label>
        <textarea
          id="rider-notes"
          rows={3}
          value={rider.riderNotes}
          onChange={setField("riderNotes")}
          placeholder="Flight number, a second helmet, a phone mount…"
          className={`${box} mt-2 h-auto py-3`}
        />
      </div>
    </div>
  );
}

const box =
  "border-line text-16 w-full rounded-2xl border bg-paper px-4 text-ink placeholder:text-ink-faint transition-colors hover:border-line-strong focus:border-[var(--color-beep)] focus:outline-none focus:ring-4 focus:ring-[color-mix(in_oklab,var(--color-beep)_18%,transparent)] user-invalid:border-[var(--color-flag)]";

function Input({
  id,
  label,
  hint,
  optional,
  ...rest
}: {
  id: string;
  label: string;
  hint?: string;
  optional?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="text-14 font-medium">
        {label}{" "}
        {optional ? (
          <span className="font-normal text-ink-faint">Optional</span>
        ) : null}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${box} mt-2 h-14`}
        {...rest}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-12 text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ===================================================================== */
/* Step 4 — confirm                                                       */
/* ===================================================================== */

function ReviewStep({
  bike,
  when,
  days,
  where,
  drop,
  rider,
  total,
  onEdit,
}: {
  bike: Bike;
  when: string;
  days: number | null;
  where: string;
  drop: string | null;
  rider: Record<string, string>;
  total: number | null;
  onEdit: (step: number) => void;
}) {
  const rows: { label: string; value: React.ReactNode; step: number }[] = [
    {
      label: "When",
      value: (
        <>
          {when}
          {days ? (
            <span className="block text-ink-soft">
              {days} {days === 1 ? "day" : "days"} charged
            </span>
          ) : null}
        </>
      ),
      step: 0,
    },
    {
      label: "Where",
      value: (
        <>
          {where}
          <span className="block text-ink-soft">
            {drop ? `Collected from ${drop}` : "Collected from the same place"}
          </span>
        </>
      ),
      step: 1,
    },
    {
      label: "Rider",
      value: (
        <>
          {rider.riderName}
          <span className="block text-ink-soft">
            {rider.riderPhone} · {rider.riderEmail}
          </span>
          {rider.licenceNumber ? (
            <span className="block text-ink-soft">
              Licence {rider.licenceNumber}
            </span>
          ) : null}
        </>
      ),
      step: 2,
    },
  ];

  return (
    <div className="mt-8 grid gap-4">
      <dl className="border-line divide-line divide-y overflow-hidden rounded-2xl border bg-paper">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start gap-4 p-4 sm:p-5">
            <dt className="w-16 shrink-0 pt-0.5 text-12 tracking-[0.1em] text-ink-faint uppercase">
              {r.label}
            </dt>
            <dd className="text-15 min-w-0 flex-1 break-words">{r.value}</dd>
            <button
              type="button"
              onClick={() => onEdit(r.step)}
              className="text-13 shrink-0 font-medium text-[var(--color-beep-ink)] underline-offset-4 hover:underline"
            >
              Edit
            </button>
          </div>
        ))}
      </dl>

      <div className="border-line rounded-2xl border bg-paper p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-15">Hire</span>
          <span className="tnum text-15 font-medium">
            {total === null ? "—" : rupees(total)}
          </span>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-3 text-ink-soft">
          <span className="text-14">Deposit, refundable</span>
          <span className="tnum text-14">{rupees(bike.deposit)}</span>
        </div>
        <div className="border-line mt-3 flex items-baseline justify-between gap-3 border-t pt-3">
          <span className="text-15 font-medium">Pay on collection</span>
          <span className="tnum display text-[1.7rem] text-[var(--color-beep-ink)]">
            {total === null ? "—" : rupees(total + bike.deposit)}
          </span>
        </div>
        <p className="mt-2 text-12 text-ink-faint">
          Nothing is charged now. The deposit comes back when the bike does.
        </p>
      </div>

      <div className="border-line rounded-2xl border border-dashed p-4 sm:p-5">
        <p className="text-14 font-medium">Bring with you</p>
        <ul className="text-13 mt-2 grid gap-1 text-ink-soft">
          {site.documents.map((d) => (
            <li key={d}>— {d}</li>
          ))}
        </ul>
        <p className="mt-3 text-12 text-ink-faint">
          By confirming you agree to the{" "}
          <Link
            href="/terms"
            target="_blank"
            className="underline underline-offset-4 hover:text-ink"
          >
            hire terms
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

/* ===================================================================== */
/* Summary — beside the steps on a wide screen, in the dock on a phone    */
/* ===================================================================== */

function Summary({
  bike,
  photo,
  when,
  days,
  total,
  confirmed,
  compact = false,
}: {
  bike: Bike;
  photo: Photo;
  when: { from: string; to: string } | null;
  days: number | null;
  total: number | null;
  confirmed: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "grid gap-3"
          : "border-line overflow-hidden rounded-[1.75rem] border bg-shell shadow-[0_30px_80px_-44px_rgb(16_24_20/0.3)]"
      }
    >
      {photo ? (
        /* eslint-disable-next-line @next/next/no-img-element -- local WebP or API path */
        <img
          src={photo.src}
          alt={photo.alt}
          className="aspect-[16/10] w-full object-cover"
          style={{ objectPosition: photo.focus }}
        />
      ) : null}
      <div className={compact ? "grid gap-3" : "grid gap-4 p-6"}>
        {compact ? null : (
          <div>
            <p className="text-12 text-ink-faint">
              {categoryLabel(bike.category)}
            </p>
            <p className="display text-[1.7rem] leading-tight">{bike.name}</p>
          </div>
        )}
        <dl className="grid gap-2 text-14">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Collect</dt>
            <dd className="text-right">{when?.from ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Return</dt>
            <dd className="text-right">{when?.to ?? "—"}</dd>
          </div>
          <div className="border-line flex justify-between gap-3 border-t pt-2">
            <dt className="text-ink-soft">
              Hire{days ? ` · ${days} ${days === 1 ? "day" : "days"}` : ""}
            </dt>
            <dd className="tnum font-medium">
              {total === null ? "—" : rupees(total)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">Deposit, refundable</dt>
            <dd className="tnum">{rupees(bike.deposit)}</dd>
          </div>
        </dl>
        <p className="text-12 text-ink-faint">
          {confirmed
            ? "Priced live for these dates at today’s rates."
            : "An estimate until the dates are checked."}{" "}
          Paid on collection — nothing online.
        </p>
      </div>
    </div>
  );
}

/* ===================================================================== */
/* The dock                                                               */
/* ===================================================================== */

function Dock({
  step,
  total,
  days,
  deposit,
  pricing,
  canContinue,
  unavailable,
  onBack,
  onNext,
  detailsOpen,
  onToggleDetails,
  details,
}: {
  step: number;
  total: number | null;
  days: number | null;
  deposit: number;
  pricing: boolean;
  canContinue: boolean;
  unavailable: boolean;
  onBack: () => void;
  onNext: () => void;
  detailsOpen: boolean;
  onToggleDetails: () => void;
  details: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const last = step === STEPS.length - 1;

  return (
    <motion.div
      initial={reduce ? false : { y: 120, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 30, delay: 0.15 }}
      className="fixed inset-x-0 bottom-0 z-40 lg:bottom-6 lg:flex lg:justify-center lg:px-6"
    >
      <div className="border-line-strong w-full border-t bg-paper/90 backdrop-blur-2xl backdrop-saturate-150 lg:w-[min(46rem,100%)] lg:rounded-[1.75rem] lg:border lg:shadow-[0_24px_60px_-24px_rgb(16_24_20/0.3)]">
        {/* The breakdown, opened from the total on a phone. */}
        <AnimatePresence initial={false}>
          {detailsOpen ? (
            <motion.div
              key="details"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                duration: reduce ? 0 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="overflow-hidden lg:hidden"
            >
              <div
                id="dock-details"
                className="border-line border-b px-5 pt-5 pb-4"
              >
                {details}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="flex items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-3 lg:py-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back a step"
              className="press border-line hover:border-line-strong grid size-12 shrink-0 place-items-center rounded-full border text-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleDetails}
            aria-expanded={detailsOpen}
            aria-controls="dock-details"
            className="min-w-0 flex-1 text-left lg:pointer-events-none lg:pl-3"
          >
            <span className="flex items-center gap-1 text-12 text-ink-faint">
              <span className="truncate">
                {days ? `${days} ${days === 1 ? "day" : "days"}` : "Your hire"}
                <span className="tnum"> · + {rupees(deposit)} deposit</span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={`size-3.5 shrink-0 transition-transform lg:hidden ${detailsOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path d="M6 15l6-6 6 6" />
              </svg>
              <span className="sr-only">
                {detailsOpen ? "Hide the breakdown" : "Show the breakdown"}
              </span>
            </span>
            <motion.span
              key={total ?? "none"}
              initial={reduce ? false : { y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className={`tnum block text-[1.45rem] leading-tight font-semibold ${pricing ? "opacity-60" : ""}`}
            >
              {total === null ? "—" : rupees(total)}
            </motion.span>
          </button>

          {last ? (
            <ConfirmButton />
          ) : (
            <button
              type="button"
              onClick={onNext}
              disabled={!canContinue}
              className="press text-15 flex h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--color-beep)] px-6 font-semibold text-night shadow-[0_0_34px_-8px_var(--color-beep)] transition-opacity disabled:opacity-40 disabled:shadow-none"
            >
              {unavailable ? "Not free" : "Continue"}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="press text-15 flex h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--color-beep)] px-6 font-semibold text-night shadow-[0_0_34px_-8px_var(--color-beep)] disabled:opacity-60"
    >
      {pending ? (
        <>
          <span className="size-4 animate-spin rounded-full border-2 border-night border-t-transparent" />
          Holding it…
        </>
      ) : (
        "Confirm booking"
      )}
    </button>
  );
}
