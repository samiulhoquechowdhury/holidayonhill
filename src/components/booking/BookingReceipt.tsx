"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { EASE } from "@/lib/motion";
import { Confetti } from "./Confetti";

export type ReceiptLine = { label: string; value: string };

/**
 * The moment after somebody books: confetti, and a receipt that prints.
 *
 * A tick draws itself, the heading settles in, and the receipt feeds out of
 * a slot line by line, the way a till receipt does — everything they asked
 * for, with who it is for and what is payable now. Then two ways on: to the
 * account where it now lives, and a print of the receipt itself.
 *
 * What it says is careful about the one thing it must not overstate: these
 * are requests the office confirms in writing, so the receipt says
 * "requested" and "nothing payable yet" rather than "paid" or "confirmed".
 */
export function BookingReceipt({
  kicker = "Request received",
  title,
  intro,
  item,
  itemNote,
  reference,
  lines,
  traveller,
  dueNow = "Nothing yet",
  footnote,
  accountHref = "/account/bookings",
  accountLabel = "See it in your account",
  explore,
  className,
}: {
  kicker?: string;
  title: string;
  intro: string;
  /** What was booked, as the receipt's headline. */
  item: string;
  itemNote?: string;
  reference?: string;
  lines: ReceiptLine[];
  traveller?: { name: string; email: string; phone?: string };
  dueNow?: string;
  footnote: string;
  accountHref?: string;
  accountLabel?: string;
  /** "More like this", beside the way home. */
  explore?: { href: string; label: string };
  className?: string;
}) {
  const reduce = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [stamp] = useState(() =>
    new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date()),
  );

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const rows: ReceiptLine[] = [
    ...lines,
    ...(traveller
      ? [
          { label: "Lead traveller", value: traveller.name },
          { label: "Email", value: traveller.email },
          ...(traveller.phone
            ? [{ label: "Mobile", value: traveller.phone }]
            : []),
        ]
      : []),
  ];

  const feed = reduce ? 0 : 1;

  return (
    <div className={cn("relative mx-auto max-w-xl text-center", className)}>
      <Confetti />

      {/* The tick, drawing itself. */}
      <motion.span
        initial={{ scale: reduce ? 1 : 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto grid size-16 place-items-center rounded-full bg-ink text-paper shadow-[var(--shadow-soft)] print:hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-8">
          <motion.path
            d="M5 12.5 10 17.5 19 7"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.25, duration: 0.5, ease: EASE }}
          />
        </svg>
      </motion.span>

      <motion.div
        initial={{ opacity: 0, y: reduce ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
        className="print:hidden"
      >
        <p className="u-label mt-6 text-ink-faint">{kicker}</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-display text-36 outline-none sm:text-48"
        >
          {title}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-16 text-ink-soft">{intro}</p>
      </motion.div>

      {/* --- The receipt, feeding out of its slot ------------------------ */}
      <div className="relative mt-10 text-left">
        <div
          aria-hidden="true"
          className="relative z-10 mx-auto h-3 w-[calc(100%+1rem)] -translate-x-2 rounded-full bg-ink shadow-[0_6px_14px_-6px_rgb(0_0_0/0.45)] print:hidden"
        />
        <div className="-mt-1.5 overflow-hidden px-2 pb-6">
          <motion.article
            aria-label="Your booking receipt"
            initial={{ y: feed ? "-104%" : 0 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.6, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            className="u-receipt relative bg-paper px-6 pt-8 pb-10 shadow-[0_24px_48px_-24px_rgb(46_42_36/0.45)] sm:px-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-display text-22">Holiday on Hill</p>
                <p className="u-label mt-1 text-ink-faint">Guwahati · Assam</p>
              </div>
              <p className="u-num text-right text-12 text-ink-faint">
                {stamp}
                {reference ? (
                  <>
                    <br />
                    <span className="text-ink">{reference}</span>
                  </>
                ) : null}
              </p>
            </div>

            <Perforation />

            <p className="u-label text-ink-faint">Booked</p>
            <p className="mt-2 text-22 leading-snug">{item}</p>
            {itemNote ? (
              <p className="mt-1 text-14 text-ink-soft">{itemNote}</p>
            ) : null}

            <Perforation />

            <dl className="flex flex-col gap-3">
              {rows.map((row, i) => (
                <motion.div
                  key={`${row.label}-${i}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.1 + i * 0.07 * feed, duration: 0.3 }}
                  className="flex items-baseline justify-between gap-6"
                >
                  <dt className="shrink-0 text-14 text-ink-faint">
                    {row.label}
                  </dt>
                  <dd className="u-num min-w-0 text-right text-14 break-words text-ink">
                    {row.value}
                  </dd>
                </motion.div>
              ))}
            </dl>

            <Perforation />

            <div className="flex items-baseline justify-between gap-4">
              <span className="text-16">Payable now</span>
              <span className="u-num font-display text-28">{dueNow}</span>
            </div>
            <p className="mt-4 text-12 text-ink-faint">{footnote}</p>

            {/* A barcode, for the look of a real slip — no data in it. */}
            <div
              aria-hidden="true"
              className="mt-7 h-10 w-full opacity-80"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, var(--ink) 0 2px, transparent 2px 4px, var(--ink) 4px 5px, transparent 5px 8px, var(--ink) 8px 11px, transparent 11px 13px)",
              }}
            />
          </motion.article>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 2, duration: 0.4, ease: EASE }}
        className="mt-4 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:justify-center print:hidden"
      >
        <Link
          href={accountHref}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-16 whitespace-nowrap text-paper transition-opacity hover:opacity-90"
        >
          {accountLabel}
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-[var(--ink-hairline-strong)] px-7 text-16 whitespace-nowrap text-ink transition-colors hover:border-ink"
        >
          Print receipt
        </button>
        {explore ? (
          <Link
            href={explore.href}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ink-hairline-strong)] px-7 text-16 whitespace-nowrap text-ink transition-colors hover:border-ink"
          >
            {explore.label}
          </Link>
        ) : null}
      </motion.div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: reduce ? 0 : 2.2, duration: 0.4 }}
        className="mt-5 print:hidden"
      >
        <Link
          href="/"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-shell px-7 text-16 text-ink transition-colors hover:bg-[rgb(46_42_36/0.08)]"
        >
          <span aria-hidden="true">←</span> Go to the home page
        </Link>
      </motion.p>
    </div>
  );
}

function Perforation() {
  return (
    <div
      aria-hidden="true"
      className="my-6 border-t-2 border-dashed border-[var(--ink-hairline-strong)]"
    />
  );
}
