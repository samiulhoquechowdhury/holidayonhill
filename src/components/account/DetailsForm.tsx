"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  saveDetails,
  type DetailsResult,
} from "@/app/(account)/account/details/actions";

export function DetailsForm({
  name,
  email,
  phone,
}: {
  name: string;
  email: string;
  phone: string;
}) {
  const [state, action] = useActionState<DetailsResult, FormData>(
    saveDetails,
    null,
  );
  const fieldError = (f: "name" | "phone") =>
    state && !state.ok && state.field === f ? state.error : undefined;

  return (
    <form action={action} className="grid max-w-xl gap-6">
      <Field
        id="details-name"
        name="name"
        label="Full name"
        autoComplete="name"
        defaultValue={name}
        required
        hint="As on your ID. Permits are issued in this name."
        error={fieldError("name")}
      />

      <div>
        <p className="u-label text-ink-soft">Email</p>
        <p className="mt-2 flex min-h-12 items-center rounded-[var(--radius-input)] bg-shell px-4 text-16 text-ink-soft">
          {email}
        </p>
        <p className="mt-2 text-14 text-ink-faint">
          The address you sign in with. To change it, email the office.
        </p>
      </div>

      <Field
        id="details-phone"
        name="phone"
        label="Mobile"
        type="tel"
        autoComplete="tel"
        defaultValue={phone}
        hint="How the office reaches you about a trip. With the country code if you are outside India."
        error={fieldError("phone")}
      />

      {state && !state.ok && !state.field ? (
        <p role="alert" className="text-14 text-clay-ink">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? (
        <p role="status" className="text-14 text-ink-soft">
          Saved. Your booking forms will use these from now on.
        </p>
      ) : null}

      <Save />
    </form>
  );
}

function Save() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 justify-self-start rounded-full bg-ink px-8 text-16 text-night-text transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Saving…" : "Save changes"}
    </button>
  );
}

function Field({
  id,
  name,
  label,
  type = "text",
  autoComplete,
  defaultValue,
  required,
  hint,
  error,
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete: string;
  defaultValue: string;
  required?: boolean;
  hint?: string;
  error?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="u-label block text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [hintId, errorId].filter(Boolean).join(" ") || undefined
        }
        className="mt-2 min-h-12 w-full rounded-[var(--radius-input)] border border-[var(--ink-hairline-strong)] bg-paper px-4 text-16 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
      />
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
