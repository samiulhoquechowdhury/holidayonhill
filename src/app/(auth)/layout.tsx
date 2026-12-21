import { Logo } from "@/components/layout/Logo";
import { site } from "@/config/site";

/**
 * The shell for signing in and registering: the mark, the name, the form.
 *
 * ## Why these two pages get their own group
 *
 * Signing in is one task with one outcome. The site header offers
 * "Destinations · Activities · Homestays · Account" — four ways to abandon
 * it — and the footer adds a sitemap below the password box. Neither helps
 * anyone who arrived here to get in, and the "Account" link is actively
 * confusing next to a sign-in form.
 *
 * It matters most for the office. `/admin` sends staff to `/sign-in`, so the
 * screen an operator meets is the public marketing chrome wrapped around
 * their staff login — a screenshot of the admin that looks like a screenshot
 * of the brochure.
 *
 * A route group rather than a flag on the page: the group changes the shell
 * without changing a single URL, and `/account` stays in `(account)` with
 * the site's chrome intact, because that one *is* part of the site.
 *
 * The wordmark is the only link out, and it goes home — deliberate, so the
 * page is a dead end in every direction except finishing or leaving.
 */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <p className="u-label text-ink-softer mt-3">{site.name}</p>
        </div>

        {children}
      </div>
    </div>
  );
}
