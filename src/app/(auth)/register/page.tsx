import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { registerAccount } from "@/app/(account)/auth-actions";
import { isSafePath } from "@/lib/safe-path";
import { AuthForm } from "@/components/account/AuthForm";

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
    <div className="mt-10">
      <h1 className="text-center text-28 text-ink">Create an account</h1>

      <p className="mt-3 text-center text-14 text-ink-soft">
        So your trips, permits and payments are waiting when you come back.
      </p>

      <AuthForm mode="register" action={registerAccount} redirectTo={safeTo} />

      <p className="mt-8 text-center text-14 text-ink-soft">
        Already have one?{" "}
        <Link
          href={
            safeTo
              ? `/sign-in?redirectTo=${encodeURIComponent(safeTo)}`
              : "/sign-in"
          }
          className="underline decoration-[var(--ink-hairline-strong)] underline-offset-4 hover:decoration-ink"
        >
          Sign in
        </Link>
        .
      </p>
    </div>
  );
}
