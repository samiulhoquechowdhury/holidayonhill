"use client";

import type { ReceiptLine } from "./BookingReceipt";

/**
 * Handing a finished booking to the receipt page.
 *
 * The booking flows run on their own pages; the receipt is a page of its own
 * at `/booking/confirmed`, with no header or footer. What it shows is put in
 * this tab's session storage just before the move — nothing personal goes
 * in a URL — and read back there. Session, not local: it is gone when the
 * tab closes.
 */

export type ReceiptData = {
  kicker?: string;
  title: string;
  intro: string;
  item: string;
  itemNote?: string;
  reference?: string;
  lines: ReceiptLine[];
  traveller?: { name: string; email: string; phone?: string };
  dueNow?: string;
  footnote: string;
  accountHref?: string;
  accountLabel?: string;
  /** "More like this": where the traveller came from. */
  explore: { href: string; label: string };
};

const KEY = "hoh:receipt";
export const RECEIPT_PATH = "/booking/confirmed";

export function showReceipt(data: ReceiptData) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* Storage refused (private mode): the page says it has nothing to show. */
  }
  window.location.assign(RECEIPT_PATH);
}

export function readReceipt(): ReceiptData | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ReceiptData) : null;
  } catch {
    return null;
  }
}
