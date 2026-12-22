"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { AuthResult } from "@/app/(account)/auth-actions";

/**
 * The sign-in and register forms.
 *
 * One component for both, because they differ only in which fields appear and
 * which action they post to. Two near-identical files would drift on exactly
 * the details that matter here — `autoComplete` values, the error wiring, the
 * disabled state — and the differences would be invisible until a password
 * manager stopped filling the right box.
 *
 * ## It works without JavaScript
 *
 * A plain `<form action={serverAction}>`. `useActionState` adds the inline
 * error on top; it is not what makes the form submit. Somebody on a slow
 * connection can sign in while the bundle is still arriving.
 *
 * ## Why `autoComplete` is set explicitly on every field
 *
 * `current-password` on sign-in and `new-password` on register are what tell
 * a password manager whether to offer a saved entry or to generate one.
 * Omitted, managers guess, and the common failure is a register form
 * autofilled with the password from another site — which the person then
 * cannot reproduce because they never chose it.
 */
export function AuthForm({
  mode,
  action,
  redirectTo,
}: {
  mode: "sign-in" | "register";
  action: (
    prev: AuthResult | null,
    formData: FormData,
  ) => Promise<AuthResult | null>;
  redirectTo?: string;
}) {
  const [state, formAction] = useActionState<AuthResult | null, FormData>(
    action,
    null,
  );

  const isRegister = mode === "register";

  return (
    <form action={formAction} className="mt-6 w-full">
      {/*
        Carried in the form rather than read from the URL inside the action.
        A server action does not receive the page's query string, so without
        this, "sign in to continue" would always land on /account and lose
        wherever the person was actually going.
      */}
      {redirectTo ? (
        <input type="hidden" name="redirectTo" value={redirectTo} />
      ) : null}

      {/* Name and phone side by side, so the whole form fits one screen. */}
      {isRegister ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="name"
            name="name"
            label="Your name"
            type="text"
            autoComplete="name"
            required
            autoFocus
            error={state?.field === "name" ? state.error : undefined}
          />
          <Field
            id="phone"
            name="phone"
            label="Phone"
            type="tel"
            autoComplete="tel"
          />
        </div>
      ) : null}

      <Field
        id="email"
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        required
        autoFocus={!isRegister}
        error={state?.field === "email" ? state.error : undefined}
        className={isRegister ? "mt-4" : undefined}
      />

      <Field
        id="password"
        name="password"
        label="Password"
        type="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
        required
        hint={
          isRegister
            ? "At least 12 characters. A short phrase works well."
            : undefined
        }
        error={state?.field === "password" ? state.error : undefined}
        className="mt-4"
      />

      {/*
        The general error, shown only when it is not attached to a field —
        otherwise it would appear twice for the same problem.
      */}
      {state?.error && !state.field ? (
        <p role="alert" className="mt-5 text-14 text-clay-ink">
          {state.error}
        </p>
      ) : null}

      <Submit label={isRegister ? "Create account" : "Sign in"} />
    </form>
  );
}

function Field({
  id,
  name,
  label,
  type,
  autoComplete,
  required,
  autoFocus,
  hint,
  error,
  className,
}: {
  id: string;
  name: string;
  label: string;
  type: string;
  autoComplete: string;
  required?: boolean;
  autoFocus?: boolean;
  hint?: string;
  error?: string;
  className?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  /*
   * Only password fields get the reveal, and it starts hidden. The control
   * is a real button so it is reachable by keyboard and announced; its label
   * changes with the state rather than staying "Show password" while the
   * password is on screen.
   */
  const isPassword = type === "password";
  const [revealed, setRevealed] = useState(false);

  return (
    <div className={className}>
      <label htmlFor={id} className="u-label block text-ink-soft">
        {label}
        {required ? null : (
          <span className="ml-2 text-ink-faint normal-case">optional</span>
        )}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type={isPassword && revealed ? "text" : type}
          required={required}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          /*
           * Both ids, so a field with a hint and an error reads out both
           * rather than the error replacing the rule it broke.
           */
          aria-describedby={
            [hintId, errorId].filter(Boolean).join(" ") || undefined
          }
          aria-invalid={error ? true : undefined}
          className={`mt-2 min-h-12 w-full rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-paper text-16 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
            isPassword ? "pr-12 pl-4" : "px-4"
          }`}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-pressed={revealed}
            aria-controls={id}
            aria-label={revealed ? "Hide password" : "Show password"}
            title={revealed ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 mt-2 grid w-12 place-items-center rounded-r-[var(--radius-input)] text-ink-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            <EyeIcon off={revealed} />
          </button>
        ) : null}
      </div>

      {hint ? (
        <p id={hintId} className="mt-2 text-14 text-ink-faint">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-14 text-clay-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Open eye for "show", struck-through eye for "hide".
 *
 * Inline rather than from an icon set: the admin's `Icon` component is not
 * used on the public side, and two paths are not worth coupling the two.
 * `aria-hidden` because the button beside it already carries the label.
 */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.8 12S5.4 5.5 12 5.5 22.2 12 22.2 12 18.6 18.5 12 18.5 1.8 12 1.8 12Z" />
      <circle cx="12" cy="12" r="3.2" />
      {off ? <path d="M4 20 20 4" /> : null}
    </svg>
  );
}

/**
 * Its own component because `useFormStatus` reads the nearest enclosing
 * form's state and must render *inside* that form — called from `AuthForm`
 * it would always report idle.
 */
function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-6 min-h-12 w-full rounded-full bg-ink px-6 text-night-text transition-opacity disabled:opacity-45"
    >
      {pending ? "One moment…" : label}
    </button>
  );
}
