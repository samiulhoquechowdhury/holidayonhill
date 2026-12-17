"use client";

import { useActionState, useState } from "react";
import {
  deleteRecord,
  type ActionResult,
} from "@/app/admin/(guarded)/office-actions";
import { SubmitButton } from "./ActionForm";

/**
 * The one destructive control in the office.
 *
 * ## Why it is a separate region and not a fourth button on the form
 *
 * Save, cancel and view-on-site are all recoverable; this is not. Sitting in
 * the same row, it would be one mis-aimed click from "Save changes", and the
 * two actions would look equally ordinary. It is below the form, in its own
 * bordered block, with the heading saying what it does.
 *
 * ## Why typing the name, rather than an "Are you sure?"
 *
 * A confirm dialog is dismissed by the same reflex that opened it — the
 * second click follows the first before the sentence is read. Typing the
 * record's name cannot be done by reflex: it requires looking at *which*
 * record this is, which is the one thing a wrong delete gets wrong. The
 * comparison is case-insensitive and trims, because this is a check against
 * acting without looking, not a spelling test.
 *
 * The server checks it too, against the name the API holds rather than the
 * one in this component's props. See `deleteRecord`.
 *
 * ## Why it starts collapsed
 *
 * An always-visible name box invites filling in. Closed, the panel is one
 * line of text and a button; the box only appears once somebody has said
 * they mean to delete something.
 */
export function DeleteRecord({
  resource,
  id,
  name,
  singular,
}: {
  resource: string;
  id: string;
  /** The record's own title, as the operator will have to type it. */
  name: string;
  singular: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState<ActionResult | null, FormData>(
    deleteRecord,
    null,
  );

  return (
    <section
      aria-labelledby={`delete-${id}`}
      className="mt-12 max-w-[46rem] rounded-lg border border-[var(--color-clay)] p-5"
    >
      <h2
        id={`delete-${id}`}
        className="text-14 font-medium text-[var(--office-text)]"
      >
        Delete this {singular}
      </h2>

      <p className="text-13 mt-2 text-[var(--office-muted)]">
        This removes the record and anything attached to it. It cannot be undone
        from here — the audit log keeps a copy of the row, so an administrator
        can reconstruct it, but nothing on the site will. To take a {singular}{" "}
        that once ran off the site, archive it instead.
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-13 mt-4 min-h-8 cursor-pointer rounded-md border border-[var(--color-clay)] px-3 text-[var(--color-clay-ink)] transition-colors hover:bg-[var(--color-blush)]"
        >
          Delete {singular}…
        </button>
      ) : (
        <form action={formAction} className="mt-4">
          <input type="hidden" name="resource" value={resource} />
          <input type="hidden" name="id" value={id} />

          <label
            htmlFor={`confirm-${id}`}
            className="text-13 block text-[var(--office-text)]"
          >
            Type <strong className="font-medium">{name}</strong> to confirm.
          </label>

          <input
            id={`confirm-${id}`}
            name="confirm"
            type="text"
            autoComplete="off"
            autoFocus
            aria-describedby={
              state && !state.ok ? `delete-err-${id}` : undefined
            }
            className="mt-2 w-full max-w-sm rounded-lg border border-[var(--office-line-strong)] bg-[var(--office-surface)] px-3 py-2 text-14 text-[var(--office-text)] outline-none focus-visible:border-[var(--office-text)] focus-visible:ring-2 focus-visible:ring-[var(--office-accent)]/15"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SubmitButton variant="danger" pendingLabel="Deleting…">
              Delete permanently
            </SubmitButton>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-13 cursor-pointer text-[var(--office-muted)] underline-offset-4 hover:text-[var(--office-text)] hover:underline"
            >
              Cancel
            </button>
          </div>

          {state && !state.ok ? (
            <p
              id={`delete-err-${id}`}
              role="alert"
              className="text-13 mt-3 text-[var(--color-clay-ink)]"
            >
              {state.error}
            </p>
          ) : null}
        </form>
      )}
    </section>
  );
}
