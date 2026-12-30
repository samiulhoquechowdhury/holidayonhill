import type { Metadata } from "next";
import { ReceiptView } from "./ReceiptView";

export const metadata: Metadata = {
  title: "Booking request received",
  robots: { index: false, follow: false },
};

/**
 * The receipt, as a page of its own.
 *
 * No header and no footer (`ChromeGate` hides them here): the moment after a
 * booking is about the booking. The page offers three ways on — the
 * account, more of the same kind of thing, and the home page.
 */
export default function BookingConfirmedPage() {
  return <ReceiptView />;
}
