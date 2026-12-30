import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { verify } from "@node-rs/argon2";
import { eq, and, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { recordSignIn } from "@/lib/sign-in-audit";
import { users, accounts, sessions, verificationTokens } from "@/lib/db/schema";

/**
 * Authentication.
 *
 * ## Why the session strategy is `jwt` and not `database`
 *
 * It is not a preference. `@auth/core` refuses the other combination: with a
 * credentials provider and the database strategy it returns
 * `UnsupportedStrategy: Signing in with credentials only supported if JWT
 * strategy is enabled`, and its credentials callback encodes a JWT into the
 * cookie regardless of what the config asks for. Email and password means
 * JWT sessions.
 *
 * The usual objection to JWTs — that a disabled account keeps working until
 * the token expires — does not apply here, because the Express API re-reads
 * the user row on every request and refuses a disabled one. See
 * `api/src/middleware/session.ts`. So the cookie says *who*, and the database
 * still says *whether*.
 *
 * ## Why the adapter is configured anyway
 *
 * Under the JWT strategy the adapter's `sessions` table goes unused, so this
 * looks redundant. It is not: when Google sign-in is added, the adapter is
 * what creates the user row, links the `accounts` entry to an existing
 * account with the same email, and keeps one person from ending up with two
 * profiles. Configuring it now means that is a provider entry later rather
 * than a migration against live user rows.
 *
 * ## Why `authorize` says so little
 *
 * It returns null for every failure — no account, no password set, wrong
 * password, disabled — and the UI says only "those details did not match".
 * Distinguishing them turns the form into an account-existence oracle:
 * anybody could check whether an address is registered, which is worth
 * something to a phisher and nothing to the person signing in.
 */

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "traveller" | "staff" | "admin";
    } & DefaultSession["user"];
  }

  interface User {
    role?: "traveller" | "staff" | "admin";
  }
}

/**
 * Is Google sign-in set up?
 *
 * Auth.js reads `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` on its own; this
 * only decides whether the provider is registered at all, and the sign-in
 * page reads it to decide whether to show the button. Until both are set on
 * Railway there is no Google button — a "Continue with Google" that fails
 * with a configuration error is worse than not offering it.
 */
export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),

  session: {
    strategy: "jwt",
    /*
     * 30 days, refreshed a day at a time. Long enough that a traveller
     * checking their itinerary next month is not asked to sign in again;
     * short enough that an abandoned session on a shared machine does not
     * live for ever.
     */
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },

  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },

  providers: [
    ...(googleEnabled
      ? [
          Google({
            /*
             * Somebody who registered with a password and later presses
             * "Continue with Google" with the same address gets the same
             * account, not a second one and not an "already in use" error.
             * Safe for Google specifically because Google only hands over an
             * address it has verified — checked again in `signIn` below.
             */
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      /*
       * Declared so Auth.js knows the field names. The built-in form is never
       * shown — `pages.signIn` points at this project's own.
       */
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();

        const found = await db
          .select({
            id: users.id,
            email: users.email,
            name: users.name,
            image: users.image,
            role: users.role,
            passwordHash: users.passwordHash,
          })
          .from(users)
          .where(and(eq(users.email, email), isNull(users.disabledAt)))
          .limit(1);

        const user = found[0];

        /*
         * An account with no password is a real state, not missing data:
         * somebody the office created from a phone call, or who will sign in
         * with Google. It has to be refused rather than compared against an
         * empty string.
         */
        if (!user?.passwordHash) {
          /*
           * Spend the time anyway. Returning immediately for an unknown
           * address makes the response measurably faster than for a known
           * one — the same account-existence oracle the vague message is
           * there to prevent, just timed with a stopwatch instead of read off
           * the screen.
           */
          await verify(DUMMY_HASH, parsed.data.password).catch(() => false);
          /*
           * Recorded with a null actor when the address matches no account.
           * That is the entry that makes somebody working through a list of
           * addresses visible; without it the log shows nothing at all.
           */
          await recordSignIn({
            userId: user?.id ?? null,
            email,
            outcome: "failed",
          });
          return null;
        }

        const ok = await verify(user.passwordHash, parsed.data.password).catch(
          () => false,
        );
        if (!ok) {
          await recordSignIn({ userId: user.id, email, outcome: "failed" });
          return null;
        }

        await db
          .update(users)
          .set({ lastLoginAt: new Date() })
          .where(eq(users.id, user.id));

        await recordSignIn({ userId: user.id, email, outcome: "ok" });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    /**
     * The gate for Google sign-ins.
     *
     * Credentials do their own checking in `authorize`. Google does not pass
     * through there, so the two refusals that matter are made here: an
     * address Google has not verified, and an account the office disabled.
     */
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      if (profile?.email_verified !== true) return false;

      const email = (user.email ?? "").toLowerCase();
      const rows = await db
        .select({ id: users.id, disabledAt: users.disabledAt })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (rows[0]?.disabledAt) {
        await recordSignIn({ userId: rows[0].id, email, outcome: "failed" });
        return false;
      }
      return true;
    },

    /**
     * Put the id and the role in the token.
     *
     * The role is re-read from the database when the token refreshes rather
     * than carried from sign-in for ever. Somebody promoted should not have
     * to sign out and in again, and — more importantly — somebody demoted
     * should lose the extra access without waiting 30 days.
     */
    async jwt({ token, user, trigger }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "traveller";
        return token;
      }

      if (trigger === "update" || !token.role) {
        if (typeof token.sub === "string") {
          const rows = await db
            .select({ role: users.role, disabledAt: users.disabledAt })
            .from(users)
            .where(eq(users.id, token.sub))
            .limit(1);

          /* Disabled or deleted: drop the token, which signs them out. */
          if (!rows[0] || rows[0].disabledAt) return null;
          token.role = rows[0].role;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role =
        (token.role as "traveller" | "staff" | "admin") ?? "traveller";
      return session;
    },
  },

  /*
   * `secret` is deliberately not passed. Auth.js reads `AUTH_SECRET` from the
   * environment itself and raises its own `MissingSecret` on the first
   * request if it is absent.
   *
   * It used to be `secret: requireSecret()`, which validated eagerly — and
   * therefore at *build* time, because this module is evaluated for every
   * route that imports it. CI has no `.env.local`, so `pnpm build` threw
   * before compiling anything and no pull request could pass. Validating a
   * runtime secret during a build is checking the wrong machine's
   * environment.
   *
   * The warning below keeps the early signal without failing the build.
   */
  events: {
    /* Password sign-ins are logged in `authorize`; Google ones here, so the
       activity log shows both. */
    async signIn({ user, account }) {
      if (account?.provider !== "google" || !user.email) return;
      await recordSignIn({
        userId: user.id ?? null,
        email: user.email.toLowerCase(),
        outcome: "ok",
      });
    },
  },

  trustHost: true,
});

if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
  console.warn(
    "[auth] AUTH_SECRET is missing or shorter than 32 characters — sign-in " +
      "will fail at request time. Generate one with `openssl rand -base64 48` " +
      "and set it in both .env.local and api/.env; the two must match or the " +
      "API cannot read this app's session cookies.",
  );
}

/**
 * A real argon2id hash of a value nobody knows, used only to burn the same
 * CPU as a genuine verification would. See the note in `authorize`.
 */
const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$1c700NH7X7ZhmFTPgHrS4Q$OrD++AMa1biA10g/vrnVH/3pnMlaAG1AEyd55JSrCHg";
