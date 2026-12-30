"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/primitives/Button";
import { Eyebrow } from "@/components/primitives/Eyebrow";
import { formatINR } from "@/lib/currency";
import { requestBooking, type BookingRequestInput } from "./actions";
import { currentTraveller } from "@/app/(account)/auth-actions";
import { showReceipt } from "./receipt-store";

/** Where "more like this" goes, by what was booked. */
const EXPLORE: Record<
  BookingRequestInput["kind"],
  { href: string; label: string }
> = {
  tour: { href: "/destinations", label: "Explore more trips" },
  moto: { href: "/motorcycle-tours", label: "Explore more expeditions" },
  stay: { href: "/homestays", label: "Explore more homestays" },
  event: { href: "/events", label: "Explore more events" },
};

type Traveller = { name: string; email: string; phone: string };

/** Off to sign in, and back to this exact page afterwards. */
function goSignIn() {
  const here = window.location.pathname + window.location.search;
  window.location.assign(`/sign-in?redirectTo=${encodeURIComponent(here)}`);
}

/**
 * The last step of booking: who you are, and send.
 *
 * ## What this replaces
 *
 * All three booking widgets ended in `router.push("/checkout?…")`, and
 * `/checkout` is not a route in this application — it returned 404 in
 * production. Somebody who picked a date, set a party size and pressed
 * **Book** got an error page.
 *
 * There is no payment provider, so there is no honest checkout to send them
 * to. The expedition flow already resolved this the same way: take the
 * contact details, write the request into `enquiries`, and tell the truth
 * about what happens next. The office confirms by hand anyway — seats, room
 * allocation and permits are not things a form settles.
 *
 * ## Why a dialog and not another page
 *
 * Everything the request needs except a name and an email is already on the
 * screen behind it: the date, the party, the room or tier, the total. A
 * second page would either ask for it all again or carry it in a query
 * string that the user can edit. The summary below is rendered from the same
 * values that are sent, so what they confirm is what the office receives.
 *
 * ## It is a real modal
 *
 * `<dialog showModal()>`, so the browser provides the focus trap, the
 * backdrop, Escape, and inertness of the page behind — four things that are
 * each easy to get wrong by hand and that together decide whether somebody
 * using a keyboard can get out again.
 */
export function BookingRequestDialog({
  open,
  onClose,
  summary,
  request,
}: {
  open: boolean;
  onClose: () => void;
  /** Lines shown back to the traveller before they send. */
  summary: { label: string; value: string }[];
  /** Everything except the contact details, which this collects. */
  request: Omit<BookingRequestInput, "name" | "email" | "phone" | "notes">;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "sending" }
    | { status: "sent"; who: { name: string; email: string; phone: string } }
    /* Asking the server who is signed in, before showing the form. */
    | { status: "checking" }
    /* Nobody is: on the way to the sign-in page. */
    | { status: "signin" }
    | { status: "error"; message: string; fields?: Record<string, string> }
  >({ status: "idle" });
  const [traveller, setTraveller] = useState<Traveller | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      /*
       * Booking needs an account. Checked as the dialog opens, before
       * anything is typed: a signed-out visitor goes to sign in and comes
       * back to this page; a signed-in one gets the form with their name,
       * email and phone already in it.
       */
      setState({ status: "checking" });
      currentTraveller()
        .then((me) => {
          if (!me) {
            setState({ status: "signin" });
            goSignIn();
            return;
          }
          setTraveller(me);
          setState({ status: "idle" });
        })
        .catch(() => setState({ status: "idle" }));
    }
    if (!open && el.open) el.close();
  }, [open]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState({ status: "sending" });

    const result = await requestBooking({
      ...request,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      notes: String(form.get("notes") ?? ""),
    });

    if (result.ok) {
      const who = {
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
      };
      setState({ status: "sent", who });
      showReceipt({
        title: "Your request is in.",
        intro:
          "Someone from the office will confirm within one working day, by email or phone, with payment details.",
        item: request.title,
        lines: summary,
        traveller: who,
        dueNow: "₹0",
        footnote:
          "A request, not yet a confirmed booking. Nothing is charged until we confirm and you accept.",
        explore: EXPLORE[request.kind],
      });
      return;
    }
    if (result.reason === "auth") {
      /* Signed out since the dialog opened. */
      setState({ status: "signin" });
      goSignIn();
      return;
    }

    /*
     * The three failures are different problems and the traveller can only
     * act on one of them. "Invalid" is theirs to fix; the other two are ours,
     * and telling somebody to check their details when our database is
     * unreachable sends them round a loop they cannot win.
     */
    setState(
      result.reason === "invalid"
        ? {
            status: "error",
            message: "Check the details below.",
            fields: result.errors,
          }
        : {
            status: "error",
            message:
              result.reason === "unconfigured"
                ? "We could not reach our booking system just now. Please try again in a moment, or call us."
                : "Something went wrong at our end. Please try again, or call us and we will take the details.",
          },
    );
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      /*
       * `onCancel` fires for Escape and the backdrop. Without routing it
       * through `onClose` the dialog closes but the parent still thinks it is
       * open, and the next click on the CTA does nothing.
       */
      onCancel={onClose}
      className="u-sheet m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[var(--radius-panel)] border border-[var(--ink-hairline)] bg-paper p-0 text-ink backdrop:bg-[rgb(20_18_15/0.55)] backdrop:backdrop-blur-sm"
      aria-labelledby="booking-request-heading"
    >
      {/* The sheet's grab handle — a phone-only cue that this rises from
          the bottom and goes back down. Decorative. */}
      <span
        aria-hidden="true"
        className="mx-auto mt-3 block h-1 w-10 rounded-full bg-[var(--ink-hairline-strong)] sm:hidden"
      />
      {state.status === "checking" || state.status === "signin" ? (
        <div className="p-7 sm:p-8" role="status">
          <Eyebrow>Request to book</Eyebrow>
          <h2
            id="booking-request-heading"
            className="mt-3 font-display text-28"
          >
            {request.title}
          </h2>
          <p className="mt-4 text-16 text-ink-soft">
            {state.status === "checking"
              ? "Checking your account…"
              : "Taking you to sign in. You will come straight back here to finish booking."}
          </p>
        </div>
      ) : state.status === "sent" ? (
        <div className="px-5 py-8 sm:px-8">
          <h2 id="booking-request-heading" className="sr-only">
            Request sent
          </h2>
          <p role="status" className="text-16 text-ink-soft">
            Sent — opening your receipt…
          </p>
        </div>
      ) : (
        <form
          /* Re-keyed so the account's details fill the fields once known. */
          key={traveller?.email ?? "anon"}
          onSubmit={onSubmit}
          className="p-7 sm:p-8"
        >
          <Eyebrow>Request to book</Eyebrow>
          <h2
            id="booking-request-heading"
            className="mt-3 font-display text-28"
          >
            {request.title}
          </h2>

          {/* --- What they are confirming ----------------------------- */}
          <dl className="mt-5 flex flex-col gap-1.5 rounded-[var(--radius-card)] bg-shell p-4 text-14">
            {summary.map((row) => (
              <div key={row.label} className="flex justify-between gap-4">
                <dt className="text-ink-soft">{row.label}</dt>
                <dd className="u-num text-right">{row.value}</dd>
              </div>
            ))}
            <div className="mt-1.5 flex justify-between gap-4 border-t border-[var(--ink-hairline)] pt-2.5">
              {request.total === undefined ? (
                <dd className="text-ink-soft">
                  We will reply with a price for these dates.
                </dd>
              ) : (
                <>
                  <dt>Total</dt>
                  <dd className="u-num text-right">
                    {formatINR(request.total)}
                  </dd>
                </>
              )}
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-4">
            <Field
              id="br-name"
              name="name"
              label="Your name"
              autoComplete="name"
              required
              defaultValue={traveller?.name}
              error={state.status === "error" ? state.fields?.name : undefined}
            />
            <Field
              id="br-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              defaultValue={traveller?.email}
              error={state.status === "error" ? state.fields?.email : undefined}
            />
            <Field
              id="br-phone"
              name="phone"
              label="Phone"
              type="tel"
              autoComplete="tel"
              hint="Optional, but it is how we reach you fastest."
              defaultValue={traveller?.phone}
              error={state.status === "error" ? state.fields?.phone : undefined}
            />
            <div>
              <label htmlFor="br-notes" className="u-label block text-ink-soft">
                Anything we should know
                <span className="ml-2 text-ink-faint normal-case">
                  optional
                </span>
              </label>
              <textarea
                id="br-notes"
                name="notes"
                rows={3}
                className="mt-2 w-full rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-paper px-3 py-2 text-16"
              />
            </div>
          </div>

          {state.status === "error" ? (
            <p role="alert" className="mt-4 text-14 text-clay-ink">
              {state.message}
            </p>
          ) : null}

          <p className="text-13 mt-5 text-ink-soft">
            This is a request, not a payment. We confirm availability and send
            payment details within one working day.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 max-sm:sticky max-sm:bottom-0 max-sm:-mx-7 max-sm:mb-[-1.75rem] max-sm:flex-col-reverse max-sm:border-t max-sm:border-[var(--ink-hairline)] max-sm:bg-paper/95 max-sm:px-7 max-sm:pt-3 max-sm:pb-4 max-sm:backdrop-blur max-sm:[&>*]:w-full">
            <Button
              type="submit"
              variant="primary"
              disabled={state.status === "sending"}
            >
              {state.status === "sending" ? "Sending…" : "Send request"}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}

function Field({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  required,
  hint,
  error,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  defaultValue?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div>
      <label htmlFor={id} className="u-label block text-ink-soft">
        {label}
        {required ? null : (
          <span className="ml-2 text-ink-faint normal-case">optional</span>
        )}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        /* Both ids, so a field with a hint and an error reads out both. */
        aria-describedby={
          [hintId, errorId].filter(Boolean).join(" ") || undefined
        }
        aria-invalid={error ? true : undefined}
        className="mt-2 min-h-12 w-full rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-paper px-3 text-16"
      />
      {hint ? (
        <p id={hintId} className="mt-1.5 text-14 text-ink-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-14 text-clay-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
