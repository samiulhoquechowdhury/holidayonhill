"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/Logo";
import { BookingReceipt } from "@/components/booking/BookingReceipt";
import {
  readReceipt,
  type ReceiptData,
} from "@/components/booking/receipt-store";

export function ReceiptView() {
  /* `undefined` until storage has been read, so nothing flashes. */
  const [data, setData] = useState<ReceiptData | null | undefined>(undefined);
  useEffect(() => setData(readReceipt()), []);

  return (
    <div className="min-h-[100svh] bg-paper">
      <header className="u-container-wide flex items-center justify-between py-5 print:hidden">
        <Logo />
        <Link
          href="/"
          className="u-label inline-flex min-h-11 items-center gap-2 text-ink-soft hover:text-ink"
        >
          <span aria-hidden="true">←</span> Back to the site
        </Link>
      </header>

      <div className="u-container-wide pt-4 pb-20 sm:pt-8">
        {data === undefined ? null : data ? (
          <BookingReceipt
            kicker={data.kicker}
            title={data.title}
            intro={data.intro}
            item={data.item}
            itemNote={data.itemNote}
            reference={data.reference}
            lines={data.lines}
            traveller={data.traveller}
            dueNow={data.dueNow}
            footnote={data.footnote}
            accountHref={data.accountHref}
            accountLabel={data.accountLabel}
            explore={data.explore}
          />
        ) : (
          <div className="mx-auto max-w-md py-16 text-center">
            <h1 className="font-display text-36">No receipt to show</h1>
            <p className="mt-4 text-16 text-ink-soft">
              A receipt appears here straight after a booking is sent. Your
              requests are all in your account.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/account"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-16 text-paper"
              >
                Go to your account
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--ink-hairline-strong)] px-7 text-16 text-ink"
              >
                Go to the home page
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
