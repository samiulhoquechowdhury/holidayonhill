import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/auth";
import { signInWithPassword } from "@/app/(account)/auth-actions";
import { isSafePath } from "@/lib/safe-path";
import { AuthForm } from "@/components/account/AuthForm";
import {
  AuthSwitch,
  AuthTerms,
  GoogleButton,
  authErrorMessage,
} from "@/components/account/AuthChrome";

export const metadata: Metadata = {
  title: "Sign in",
  /*
   * Not indexed. A sign-in page in search results is a phishing target and
   * has nothing for a crawler to read.
   */
  robots: { index: false, follow: false },
};

/**
 * Sign in.
 *
 * ## Why this is a server component that may redirect
 *
 * Reading the session here opts the page out of static rendering, which is
 * correct: its content depends on who is asking. Somebody already signed in
 * does not want a sign-in form, and sending them to their account is less
 * surprising than showing a form that would sign them in as themselves
 * again.
 */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    redirectTo?: string;
    registered?: string;
    error?: string;
  }>;
}) {
  const { redirectTo, registered, error } = await searchParams;
  const errorMessage = authErrorMessage(error);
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
      <AuthSwitch active="sign-in" redirectTo={safeTo} />

      <h1 className="mt-10 font-display text-48 leading-none text-ink">
        Welcome back
      </h1>
      <p className="mt-3 text-16 text-ink-soft">
        Sign in to see your trips, permits and bookings.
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

      {registered ? (
        <p
          role="status"
          className="mt-6 rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-shell px-4 py-3 text-14 text-ink-soft"
        >
          Your account is ready. Sign in to continue.
        </p>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="mt-6 rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-shell px-4 py-3 text-14 text-clay-ink"
        >
          {errorMessage}
        </p>
      ) : null}

      {googleEnabled ? (
        <GoogleButton redirectTo={safeTo} label="Continue with Google" />
      ) : null}

      <AuthForm
        mode="sign-in"
        action={signInWithPassword}
        redirectTo={safeTo}
      />

      {/*
        No "forgot your password" link, because there is no reset flow yet —
        it needs a transactional email provider, which this project does not
        have. A link to a page that cannot help is worse than its absence;
        the office can set a password from the admin in the meantime.
      */}
      <p className="mt-5 text-14 text-ink-faint">
        Locked out? Email the office and we will reset it for you.
      </p>

      <AuthTerms verb="signing in" />
    </div>
  );
}
