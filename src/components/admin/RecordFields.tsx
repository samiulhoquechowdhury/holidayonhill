import type { FieldDescriptor } from "@/lib/admin-fields";
import {
  fieldGuide,
  groupFields,
  type FieldGuide,
} from "@/lib/admin-form-guide";
import { ImageField } from "./ImageField";
import { SlugField } from "./SlugField";

/**
 * The fields of a record, in sections, with the wording a person can follow.
 *
 * ## Why these are plain inputs and not a client component
 *
 * They render inside `RecordForm`, which is a client component, but they do
 * not need to be: a `<form>` posting to a server action works before any
 * bundle has loaded. The office works on patchy connections, and a form that
 * needs JavaScript before a price can be corrected is a form that fails at
 * the wrong moment.
 *
 * ## Where the labels come from
 *
 * The API sends a descriptor per field — key, kind, whether it is required —
 * derived from the database column. The *words* come from
 * `admin-form-guide.ts`, which also decides the order and the sections.
 * Keeping the two apart is what lets a new column appear in the form on its
 * own while still letting the form read like English; the guide explains the
 * split at length.
 *
 * ## JSON fields are still shown as JSON
 *
 * A tour's itinerary is an array of day objects. Those get a monospaced box
 * containing the actual JSON, pretty-printed, now with a worked example
 * underneath instead of only the word "JSON".
 *
 * That is a deliberate choice over a nested editor. A hand-built editor for
 * each of those shapes would be four more forms to keep in step with four
 * more schemas, and the failure mode is the bad one: it silently drops a key
 * it was not written to know about. The JSON box cannot lose a field, and the
 * API validates the structure on save and says which key is wrong. It asks
 * more of the operator and it tells the truth.
 */
export function RecordFields({
  resource,
  fields,
  mode,
  values,
  /** The field the last submit failed on, so it can be marked. */
  errorField,
}: {
  resource: string;
  fields: FieldDescriptor[];
  /** The web address only follows the name on a new record. See `SlugField`. */
  mode: "create" | "edit";
  /** Current values, when editing. Empty when creating. */
  values?: Record<string, unknown>;
  errorField?: string;
}) {
  const groups = groupFields(fields);

  return (
    <div className="grid gap-5">
      {groups.map((group, index) => (
        <section
          key={group.id}
          className="rounded-xl border border-[var(--office-line)] bg-[var(--office-surface)] p-5 sm:p-6"
        >
          <h2 className="text-15 font-medium text-[var(--office-text)]">
            {/*
              Numbered because the sections are a sequence, not a menu: the
              order is the order somebody describing a trip would think in,
              and a number is what tells you that at a glance.
            */}
            <span className="text-[var(--office-muted)] tabular-nums">
              {index + 1}.
            </span>{" "}
            {group.title}
          </h2>

          {group.blurb ? (
            <p className="text-13 mt-1 text-[var(--office-muted)]">
              {group.blurb}
            </p>
          ) : null}

          {/*
            Half-width fields sit two to a row on a wide screen. The grid is
            twelve columns rather than two so that an odd one out — a lone
            `half` field at the end of a section — still takes half the width
            instead of stretching.
          */}
          <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
            {group.fields.map((field) => {
              const guide = fieldGuide(resource, field.key);
              return (
                <div
                  key={field.key}
                  className={guide.half ? "sm:col-span-1" : "sm:col-span-2"}
                >
                  <Field
                    resource={resource}
                    field={field}
                    guide={guide}
                    mode={mode}
                    value={values?.[field.key]}
                    invalid={errorField === field.key}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/* Single-image columns. `gallery` is a list and keeps its text area. */
const IMAGE_FIELD = /^(image|heroImage|thumbnail)$/;

const LABEL = "text-13 block font-medium text-[var(--office-text)]";
const HINT = "text-12 mt-1.5 block text-[var(--office-muted)]";
const BOX =
  "text-14 mt-1.5 w-full rounded-lg border border-[var(--office-line)] bg-paper px-3 py-2 text-ink " +
  "outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10";
const INVALID = "border-clay-ink ring-2 ring-clay-ink/15";

function Field({
  resource,
  field,
  guide,
  mode,
  value,
  invalid,
}: {
  resource: string;
  field: FieldDescriptor;
  guide: FieldGuide;
  mode: "create" | "edit";
  value: unknown;
  invalid: boolean;
}) {
  const { key, kind, required, options } = field;
  const label = guide.label ?? field.label;
  const box = invalid ? `${BOX} ${INVALID}` : BOX;
  const id = `field-${key}`;
  /*
   * The help is wired to the control with `aria-describedby` rather than only
   * sitting near it, so a screen reader reads the explanation as part of the
   * field instead of as stray text after it.
   */
  const hintId = `${id}-hint`;
  const hint = guide.help ?? defaultHint(kind);
  const describedBy = hint ? hintId : undefined;

  /*
   * Image paths get a picker rather than a bare text box.
   *
   * Matched on the field name rather than a new kind from the API, because
   * the column really is `text` and the path really is typeable — the picker
   * writes the same string a person would. Keeping it out of the descriptor
   * means the admin can gain this without the API having to agree first.
   */
  if (kind === "text" && IMAGE_FIELD.test(key)) {
    return (
      <ImageField
        name={key}
        label={label}
        required={required}
        defaultValue={str(value)}
        hint={
          hint ??
          "Upload a photograph, choose one already in the library, or paste a path."
        }
      />
    );
  }

  /*
   * The web address writes itself from the name, on a new record only.
   *
   * Matched on the field name for the same reason the image picker is: the
   * column is an ordinary text one and the value stays typeable, so this is
   * the admin presenting a text field more helpfully rather than a new kind
   * the API has to agree to.
   */
  if (kind === "text" && key === "slug" && mode === "create") {
    return (
      <SlugField
        name={key}
        id={id}
        label={label}
        required={required}
        hint={hint}
        defaultValue={str(value)}
        /*
         * Whichever of these the resource has: tours and expeditions call it
         * `title`, everything else calls it `name`. Both are listed rather
         * than resolved per resource, because only one of them is ever on the
         * form and a resource that grows the other should not need an edit
         * here. `SlugField` ignores the ids it cannot find.
         */
        sourceIds={["field-title", "field-name"]}
        className={box}
        labelClassName={LABEL}
        hintClassName={HINT}
      />
    );
  }

  if (kind === "boolean") {
    /*
     * A switch-like row rather than a bare checkbox with a word beside it.
     * These are the fields that change what the public sees — whether
     * something is featured, whether it can be booked — and they were the
     * easiest thing on the form to tick by accident.
     */
    return (
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--office-line)] px-3.5 py-3 hover:bg-[var(--office-sunken)]">
        <input
          type="checkbox"
          name={key}
          defaultChecked={value === true}
          aria-describedby={describedBy}
          className="border-line mt-0.5 size-4 shrink-0 rounded accent-ink"
        />
        <span>
          <span className={LABEL}>{label}</span>
          {hint ? (
            <span
              id={hintId}
              className="mt-1 block text-12 text-[var(--office-muted)]"
            >
              {hint}
            </span>
          ) : null}
        </span>
      </label>
    );
  }

  if (kind === "enumList") {
    const selected = new Set(Array.isArray(value) ? value.map(String) : []);
    return (
      <fieldset>
        <legend className={LABEL}>
          {label}
          {required ? <Required /> : null}
        </legend>
        {hint ? (
          <p id={hintId} className={HINT}>
            {hint}
          </p>
        ) : null}
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(options ?? []).map((option) => (
            /*
             * Each option is its own bordered chip. Ticking the right four of
             * eleven states out of a wrapped run of bare checkboxes meant
             * reading carefully to see which label belonged to which box.
             */
            <label
              key={option}
              className="text-13 flex cursor-pointer items-center gap-2 rounded-full border border-[var(--office-line)] py-1.5 pr-3.5 pl-3 hover:bg-[var(--office-sunken)]"
            >
              <input
                type="checkbox"
                name={key}
                value={option}
                defaultChecked={selected.has(option)}
                className="border-line size-3.5 rounded accent-ink"
              />
              {humanise(option)}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
        {required ? <Required /> : null}
      </label>

      {kind === "enum" ? (
        <select
          id={id}
          name={key}
          defaultValue={str(value)}
          aria-describedby={describedBy}
          className={box}
        >
          {/* Offered only where the column accepts it. */}
          {!required ? <option value="">Not set</option> : null}
          {(options ?? []).map((option) => (
            <option key={option} value={option}>
              {humanise(option)}
            </option>
          ))}
        </select>
      ) : kind === "json" ? (
        <textarea
          id={id}
          name={key}
          rows={10}
          spellCheck={false}
          defaultValue={json(value)}
          aria-describedby={describedBy}
          className={`${box} text-13 font-mono`}
        />
      ) : kind === "stringList" ? (
        <textarea
          id={id}
          name={key}
          rows={5}
          defaultValue={lines(value)}
          placeholder={guide.placeholder}
          aria-describedby={describedBy}
          className={box}
        />
      ) : kind === "textarea" ? (
        <textarea
          id={id}
          name={key}
          rows={4}
          defaultValue={str(value)}
          placeholder={guide.placeholder}
          aria-describedby={describedBy}
          className={box}
        />
      ) : guide.prefix ? (
        /*
         * The prefix is a sibling of the input rather than text inside it,
         * because a "₹" typed into the box is a character the operator then
         * has to delete. `pl-7` leaves room for it; the action strips a
         * stray one anyway if somebody types it.
         */
        <div className="relative">
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 mt-[1px] -translate-y-1/2 text-14 text-[var(--office-muted)]"
          >
            {guide.prefix}
          </span>
          <input
            id={id}
            name={key}
            type="text"
            inputMode="numeric"
            defaultValue={str(value)}
            placeholder={guide.placeholder}
            aria-describedby={describedBy}
            className={`${box} pl-7`}
          />
        </div>
      ) : (
        <input
          id={id}
          name={key}
          type={kind === "date" ? "date" : "text"}
          /*
           * Numbers use a text input on purpose. `type="number"` silently
           * discards "1,20,000" as the operator types it and puts a spinner
           * on a price, and the action parses separators anyway.
           */
          inputMode={kind === "number" ? "numeric" : undefined}
          defaultValue={kind === "date" ? date(value) : str(value)}
          placeholder={guide.placeholder}
          aria-describedby={describedBy}
          className={box}
        />
      )}

      {hint ? (
        <span id={hintId} className={HINT}>
          {hint}
        </span>
      ) : null}

      {kind === "json" ? <JsonExample field={key} resource={resource} /> : null}
    </div>
  );
}

/**
 * A worked example under a JSON box.
 *
 * The operator has to produce a particular shape and the only previous
 * guidance was that it would be checked on save — which tells somebody that
 * they are about to be told they are wrong, not how to be right. On an edit
 * the box already contains a real example of the shape; on a create it is
 * empty, which is exactly when the example is needed.
 */
function JsonExample({ field, resource }: { field: string; resource: string }) {
  const example = JSON_EXAMPLES[`${resource}.${field}`] ?? JSON_EXAMPLES[field];
  if (!example) return null;

  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-12 text-[var(--office-muted)] underline-offset-4 hover:underline">
        Show me what this should look like
      </summary>
      <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--office-line)] bg-[var(--office-sunken)] p-3 font-mono text-12 text-[var(--office-text)]">
        {example}
      </pre>
    </details>
  );
}

const JSON_EXAMPLES: Record<string, string> = {
  itinerary: `[
  {
    "day": 1,
    "title": "Arrive in Jorhat",
    "description": "Met at the airport and driven to the bungalow."
  },
  {
    "day": 2,
    "title": "Into the grassland",
    "description": "An early jeep safari, back for a late breakfast."
  }
]`,
  priceBands: `[
  { "fromPax": 2, "perPerson": 95000 },
  { "fromPax": 4, "perPerson": 82000 },
  { "fromPax": 6, "perPerson": 74000 }
]`,
  bikes: `[
  { "name": "Royal Enfield Himalayan 450", "hirePrice": 32000 },
  { "name": "Royal Enfield Classic 350", "hirePrice": 26000 }
]`,
};

/** The hint for a kind of field when the guide has nothing more specific. */
function defaultHint(kind: FieldDescriptor["kind"]): string | undefined {
  if (kind === "stringList") return "One per line.";
  if (kind === "json")
    return "Structured content. The shape is checked when you save.";
  return undefined;
}

/**
 * `pending-payment` -> `Pending payment`.
 *
 * Enum values are database values and read like them. They are shown
 * humanised and submitted unchanged — the `value` attribute still carries the
 * real one, so nothing here can change what is saved.
 */
function humanise(option: string): string {
  const words = option.replace(/[-_]/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function Required() {
  return (
    <span className="text-[var(--color-clay-ink)]" title="Needed">
      {" "}
      *
    </span>
  );
}

function str(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

function lines(value: unknown): string {
  return Array.isArray(value) ? value.map(String).join("\n") : "";
}

function json(value: unknown): string {
  if (value === null || value === undefined) return "";
  return JSON.stringify(value, null, 2);
}

/** `<input type="date">` needs exactly YYYY-MM-DD. */
function date(value: unknown): string {
  const text = str(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
}
