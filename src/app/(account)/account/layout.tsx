import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { currentTraveller } from "@/app/(account)/auth-actions";
import {
  AccountSidebar,
  MobileSignOut,
} from "@/components/account/AccountSidebar";

/**
 * The gate in front of every account screen.
 *
 * ## Why the guard is a layout
 *
 * A layout runs before any page nested under it renders, so one file protects
 * `/account`, `/account/bookings`, `/account/permits` and anything added
 * later. Putting the check in each page means the next page added is public,
 * and it looks identical in the browser until somebody signs out and tries.
 *
 * This is the same reasoning as the admin's `(guarded)` group, with one
 * difference: there is no login page nested under `/account`, so no route
 * group is needed to keep it out of the guard. Sign-in lives at `/sign-in`,
 * a sibling.
 *
 * ## Why it redirects rather than showing a sign-in form
 *
 * Somebody who follows a link to their booking should land on sign-in and
 * then be returned to the booking, not dropped on a generic account page
 * having forgotten where they were going. `redirectTo` carries the original
 * path; `safeRedirect` in `auth-actions.ts` is what stops it being used to
 * bounce people off-site.
 *
 * ## Why this does not also check a role
 *
 * Every signed-in person may see their own account, including staff and
 * administrators — they are also travellers. Role only decides what the
 * *admin* area allows, which is checked there.
 */
export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    /*
     * The path is hardcoded rather than read from headers. A layout cannot
     * see the matched route of the page below it, and the `x-invoke-path`
     * style headers Next once exposed are internal and have moved before.
     * `/account` is the right landing place for all three screens; getting
     * the person back to the exact sub-page is not worth depending on an
     * undocumented header for.
     */
    redirect(`/sign-in?redirectTo=${encodeURIComponent("/account")}`);
  }

  /* From the database, so a name just edited under "Your details" shows
     at once rather than after the session token refreshes. */
  const me = await currentTraveller();

  return (
    <div className="u-container-wide pt-[calc(var(--header-h)+1.5rem)] pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+3.5rem)] lg:pb-24">
      {/* `grid-cols-1` is minmax(0,1fr), not `auto`: an implicit column sizes
          to its widest child, and on a phone that was the scrolling tab row —
          the whole page came out twice the width of the screen. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
        <AccountSidebar
          name={me?.name || session.user.name || null}
          email={me?.email ?? session.user.email ?? ""}
        />
        <div className="min-w-0">
          {children}
          <MobileSignOut />
        </div>
      </div>
    </div>
  );
}
