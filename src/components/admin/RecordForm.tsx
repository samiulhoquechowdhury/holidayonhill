"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { FieldDescriptor } from "@/lib/admin-fields";
import { RecordFields } from "./RecordFields";
import { SubmitButton } from "./ActionForm";
import {
  createRecord,
  updateRecord,
  type WriteResult,
} from "@/app/admin/(guarded)/office-actions";

/**
 * The create and edit form.
 *
 * ## Why not `ActionForm`
 *
 * That one is for a single control with hidden identifiers — change a status,
 * disable an account. This needs two things it does not have: the field that
 * failed, so the box can be marked rather than only the message shown, and a
 * success state that says where the record went. Bending `ActionForm` to do
 * both would make it worse at the twenty places it already serves.
 *
 * ## It works without JavaScript
 *
 * A plain `<form action={…}>` posting to a server action. `useActionState`
 * adds the inline error and the field marking; it is not what makes the form
 * submit. Without a bundle the operator still saves and still sees the error,
 * as a reloaded page.
 *
 * ## Why no "are you sure" on save
 *
 * Every field is pre-filled with what is there now, so a save is a diff
 * against a visible starting point, and the API records an audit entry for
 * each one. A confirm step on an edit teaches people to dismiss confirms,
 * which is what makes the one on a delete useless.
 */
export function RecordForm({
  resource,
  fields,
  mode,
  id,
  values,
  singular,
  listPath,
  publicPath,
}: {
  resource: string;
  fields: FieldDescriptor[];
  mode: "create" | "edit";
  id?: string;
  values?: Record<string, unknown>;
  singular: string;
  listPath: string;
  publicPath?: string;
}) {
  const action = mode === "create" ? createRecord : updateRecord;
  const [state, formAction] = useActionState<WriteResult | null, FormData>(
    action,
    null,
  );

  const saved = state?.ok === true;
  const failedField = state && !state.ok ? state.field : undefined;

  return (
    <form action={formAction} className="max-w-[56rem] pb-24">
      <input type="hidden" name="resource" value={resource} />
      {id ? <input type="hidden" name="id" value={id} /> : null}

      {fields.length === 0 ? (
        /*
         * Should not happen: a resource with no editable fields would mean
         * the API described none. Said plainly rather than rendering an empty
         * form with a save button that writes nothing.
         */
        <p className="text-14 text-[var(--office-muted)]">
          The API did not describe any editable fields for this {singular}.
        </p>
      ) : (
        <RecordFields
          resource={resource}
          fields={fields}
          mode={mode}
          values={values}
          errorField={failedField}
        />
      )}

      {/*
        The save bar sticks to the bottom of the viewport. These forms are
        now nine sections long, and a save button that lives only at the end
        of them means scrolling past everything to correct one price — which
        is how an operator ends up abandoning an edit half-made.

        `sticky` rather than `fixed` so it stays inside the form's column and
        cannot cover the sidebar, and the form carries bottom padding so the
        last field is never hidden behind it.
      */}
      <div className="sticky bottom-0 z-10 mt-6 -mb-24 flex flex-wrap items-center gap-3 rounded-t-xl border border-[var(--office-line)] bg-[var(--office-surface)] px-5 py-4 shadow-[0_-8px_24px_-20px_rgb(0_0_0/0.35)]">
        <SubmitButton variant="solid" pendingLabel="Saving…">
          {mode === "create" ? `Create ${singular}` : "Save changes"}
        </SubmitButton>

        <Link
          href={listPath}
          className="text-13 text-[var(--office-muted)] underline-offset-4 hover:text-[var(--office-text)] hover:underline"
        >
          Cancel
        </Link>

        {publicPath ? (
          <Link
            href={publicPath}
            target="_blank"
            rel="noreferrer"
            className="text-13 ml-auto text-[var(--office-muted)] underline-offset-4 hover:text-[var(--office-text)] hover:underline"
          >
            View on the site ↗
          </Link>
        ) : null}

        {/*
          The outcome sits in the bar beside the button that caused it, and
          takes the whole second row so a long message does not squeeze the
          buttons. It used to be a line under the form, which on a form this
          long could be off-screen at the moment it appeared — the operator
          pressed Save, saw nothing, and pressed it again.
        */}
        {state && !state.ok ? (
          <p
            role="alert"
            className="text-13 basis-full text-[var(--color-clay-ink)]"
          >
            {state.error}
          </p>
        ) : null}

        {saved ? (
          <p
            role="status"
            className="text-13 basis-full text-[var(--office-muted)]"
          >
            {mode === "create" ? (
              <>
                Created.{" "}
                <Link href={listPath} className="underline underline-offset-4">
                  Back to {singular}s
                </Link>
              </>
            ) : (
              "Saved."
            )}
          </p>
        ) : null}
      </div>
    </form>
  );
}
