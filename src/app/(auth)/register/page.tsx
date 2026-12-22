import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/auth";
import { registerAccount } from "@/app/(account)/auth-actions";
import { isSafePath } from "@/lib/safe-path";
import { AuthForm } from "@/components/account/AuthForm";
import {
  AuthSwitch,
  AuthTerms,
  GoogleButton,
} from "@/components/account/AuthChrome";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

/**
 * Register.
 *
 * ## What an account is for, and what it is not required for
 *
 * Nothing on this site is gated behind an account. Enquiries, the planner and
 * the expedition booking flow all work for somebody who is not signed in,
 * and they must keep working — requiring registration before a phone number
 * is how a travel business loses leads. An account exists so a traveller can
 * come back and find their own trips, not as a toll gate.
 *
 * The copy below says that, because a register page that does not explain why
 * it exists reads as an obstacle.
 */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;
  /*
   * Sanitised once, here, rather than at each use. The server action checks
   * it again on submit — that is the check that matters, because the action
   * is reachable without this page — but a hostile `redirectTo` should not
   * get as far as being written into the form's hidden input, where it sits
   * in the HTML looking like somewhere this site intends to send people.
   */
  const safeTo = isSafePath(redirectTo) ? redirectTo : undefined;
  const session = await auth();

  if (session?.user) {
    redirect(safeTo ?? "/account");
  }

  return (
    <div>
      <AuthSwitch active="register" redirectTo={safeTo} />

      <h1 className="mt-10 font-display text-48 leading-none text-ink">
        Create your account
      </h1>
      <p className="mt-3 text-16 text-ink-soft">
        So your trips, permits and payments are waiting when you come back.
      </p>

      {/* Sent here from a booking: say why, and that nothing is lost. */}
      {safeTo && !safeTo.startsWith("/account") ? (
        <p
          role="status"
          className="mt-6 rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-shell px-4 py-3 text-14 text-ink-soft"
        >
          {safeTo.startsWith("/destinations?resume=trip")
            ? "Sign in to confirm your booking. Your trip is saved, and you will come straight back to it."
            : "Sign in to book. You will come straight back to where you were."}
        </p>
      ) : null}

      {googleEnabled ? (
        <GoogleButton redirectTo={safeTo} label="Sign up with Google" />
      ) : null}

      <AuthForm mode="register" action={registerAccount} redirectTo={safeTo} />

      <AuthTerms verb="creating an account" />
    </div>
  );
}
