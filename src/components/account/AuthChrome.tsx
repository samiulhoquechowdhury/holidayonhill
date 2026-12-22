import Link from "next/link";
import { signInWithGoogle } from "@/app/(account)/auth-actions";

/**
 * The pieces the sign-in and register pages share: the switch between them,
 * the Google button and the line under the form.
 */

function withRedirect(path: string, redirectTo?: string) {
  return redirectTo
    ? `${path}?redirectTo=${encodeURIComponent(redirectTo)}`
    : path;
}

/**
 * Sign in | Create account.
 *
 * Two links, not tabs over one form: each is its own URL, so "create an
 * account" can be linked to, the back button does what people expect, and
 * the switch works before the JavaScript arrives. `redirectTo` is carried
 * across, so switching does not forget where the person was going.
 */
export function AuthSwitch({
  active,
  redirectTo,
}: {
  active: "sign-in" | "register";
  redirectTo?: string;
}) {
  const items = [
    {
      key: "sign-in",
      href: withRedirect("/sign-in", redirectTo),
      label: "Sign in",
    },
    {
      key: "register",
      href: withRedirect("/register", redirectTo),
      label: "Create account",
    },
  ] as const;

  return (
    <nav
      aria-label="Sign in or create an account"
      className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--ink-hairline)] bg-shell p-1"
    >
      {items.map((item) => {
        const on = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-[calc(var(--radius-control)-4px)] text-14 font-medium transition-colors duration-[var(--dur-micro)] ${
              on
                ? "bg-paper text-ink shadow-[0_1px_2px_rgb(46_42_36/0.12)]"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * "Continue with Google", and the rule under it.
 *
 * Rendered only when Google is configured (`googleEnabled`); the pages
 * decide. A form posting to a server action, so it works without script.
 */
export function GoogleButton({
  redirectTo,
  label,
}: {
  redirectTo?: string;
  label: string;
}) {
  return (
    <>
      <form action={signInWithGoogle} className="mt-8">
        {redirectTo ? (
          <input type="hidden" name="redirectTo" value={redirectTo} />
        ) : null}
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-3 rounded-[var(--radius-control)] border border-[var(--ink-hairline-strong)] bg-paper text-16 font-medium text-ink transition-colors duration-[var(--dur-micro)] hover:bg-shell focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          <GoogleMark />
          {label}
        </button>
      </form>

      <p className="mt-8 flex items-center gap-4 text-14 text-ink-faint">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--ink-hairline)]"
        />
        or with your email
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--ink-hairline)]"
        />
      </p>
    </>
  );
}

/** The four-colour G, as Google's brand guidelines ask for it. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** The terms line under the form. Both pages exist on the site. */
export function AuthTerms({ verb }: { verb: string }) {
  return (
    <p className="mt-10 text-center text-14 text-ink-faint">
      By {verb} you agree to our{" "}
      <Link
        href="/policies/terms"
        className="underline underline-offset-4 hover:text-ink"
      >
        terms
      </Link>{" "}
      and{" "}
      <Link
        href="/policies/privacy"
        className="underline underline-offset-4 hover:text-ink"
      >
        privacy policy
      </Link>
      .
    </p>
  );
}

/**
 * What Auth.js puts in `?error=` when it sends somebody back here, in words.
 *
 * `pages.error` points at /sign-in, so a refused Google sign-in lands on
 * this page with a code. Unknown codes get the generic sentence rather than
 * the code itself.
 */
export function authErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "AccessDenied":
      return "That Google account could not be used to sign in. If you think it should, email the office.";
    case "OAuthAccountNotLinked":
      return "That email address is already registered. Sign in with your password instead.";
    case "Configuration":
      return "Signing in with Google is not available right now. Use your email and password.";
    default:
      return "Signing in did not work. Try again.";
  }
}
