import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { signInWithPassword } from "@/app/(account)/auth-actions";
import { isSafePath } from "@/lib/safe-path";
import { AuthForm } from "@/components/account/AuthForm";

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
  searchParams: Promise<{ redirectTo?: string; registered?: string }>;
}) {
  const { redirectTo, registered } = await searchParams;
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
      <h1 className="text-center text-28 text-ink">Sign in</h1>

      {registered ? (
        <p
          role="status"
          className="mt-6 rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-shell px-4 py-3 text-center text-14 text-ink-soft"
        >
          Your account is ready. Sign in to continue.
        </p>
      ) : null}

      <AuthForm
        mode="sign-in"
        action={signInWithPassword}
        redirectTo={safeTo}
      />

      <p className="mt-8 text-center text-14 text-ink-soft">
        No account yet?{" "}
        <Link
          href={
            safeTo
              ? `/register?redirectTo=${encodeURIComponent(safeTo)}`
              : "/register"
          }
          className="underline decoration-[var(--ink-hairline-strong)] underline-offset-4 hover:decoration-ink"
        >
          Create one
        </Link>
        .
      </p>

      {/*
            No "forgot your password" link, because there is no reset flow
            yet — it needs a transactional email provider, which this project
            does not have. A link to a page that cannot help is worse than
            its absence; the office can set a password from the admin in the
            meantime.
          */}
      <p className="text-13 text-ink-softer mt-3 text-center">
        Locked out? Email the office and we will reset it for you.
      </p>
    </div>
  );
}
