import type { FieldDescriptor } from "@/lib/admin-fields";
import { ImageField } from "./ImageField";

/**
 * One control per field, from the descriptors the API sent.
 *
 * ## Why these are plain inputs and not a client component
 *
 * They render inside `ActionForm`, which is a client component, but they do
 * not need to be: a `<form>` posting to a server action works before any
 * bundle has loaded. The office works on patchy connections, and a form that
 * needs JavaScript before a price can be corrected is a form that fails at
 * the wrong moment.
 *
 * ## JSON fields are shown as JSON
 *
 * A tour's itinerary is an array of nineteen day objects; a price band is a
 * `fromPax` and a `perPerson`. Those get a monospaced box containing the
 * actual JSON, pretty-printed.
 *
 * That is a deliberate choice over a nested editor. A hand-built editor for
 * each of those shapes would be four more forms to keep in step with four
 * more schemas, and the failure mode is the bad one: it silently drops a key
 * it was not written to know about. The JSON box cannot lose a field, and the
 * API validates the structure on save and says which key is wrong. It asks
 * more of the operator and it tells the truth.
 */
export function RecordFields({
  fields,
  values,
  /** The field the last submit failed on, so it can be marked. */
  errorField,
}: {
  fields: FieldDescriptor[];
  /** Current values, when editing. Empty when creating. */
  values?: Record<string, unknown>;
  errorField?: string;
}) {
  return (
    <div className="grid gap-5">
      {fields.map((field) => (
        <Field
          key={field.key}
          field={field}
          value={values?.[field.key]}
          invalid={errorField === field.key}
        />
      ))}
    </div>
  );
}

/* Single-image columns. `images` is a list and keeps its text area. */
const IMAGE_FIELD = /^(image|heroImage|thumbnail)$/;

const LABEL = "text-13 block font-medium text-ink";
const HINT = "text-12 mt-1 block text-ink-faint";
const BOX =
  "text-14 mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink " +
  "outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10";
const INVALID = "border-clay-ink ring-2 ring-clay-ink/15";

function Field({
  field,
  value,
  invalid,
}: {
  field: FieldDescriptor;
  value: unknown;
  invalid: boolean;
}) {
  const { key, label, kind, required, options } = field;
  const box = invalid ? `${BOX} ${INVALID}` : BOX;
  const id = `field-${key}`;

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
        hint="Upload a photograph, choose one already in the library, or paste a path."
      />
    );
  }

  if (kind === "boolean") {
    return (
      <label className="flex items-start gap-2.5">
        <input
          type="checkbox"
          name={key}
          defaultChecked={value === true}
          className="border-line mt-0.5 size-4 rounded accent-ink"
        />
        <span className={LABEL}>{label}</span>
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
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {(options ?? []).map((option) => (
            <label key={option} className="flex items-center gap-2 text-14">
              <input
                type="checkbox"
                name={key}
                value={option}
                defaultChecked={selected.has(option)}
                className="border-line size-4 rounded accent-ink"
              />
              {option}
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
        <select id={id} name={key} defaultValue={str(value)} className={box}>
          {/* Offered only where the column accepts it. */}
          {!required ? <option value="">—</option> : null}
          {(options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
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
          className={`${box} text-13 font-mono`}
        />
      ) : kind === "stringList" ? (
        <textarea
          id={id}
          name={key}
          rows={5}
          defaultValue={lines(value)}
          className={box}
        />
      ) : kind === "textarea" ? (
        <textarea
          id={id}
          name={key}
          rows={4}
          defaultValue={str(value)}
          className={box}
        />
      ) : (
        <input
          id={id}
          name={key}
          type={kind === "date" ? "date" : kind === "number" ? "text" : "text"}
          /*
           * Numbers use a text input on purpose. `type="number"` silently
           * discards "1,20,000" as the operator types it and puts a spinner
           * on a price, and the action parses separators anyway.
           */
          inputMode={kind === "number" ? "numeric" : undefined}
          defaultValue={kind === "date" ? date(value) : str(value)}
          className={box}
        />
      )}

      {kind === "stringList" ? (
        <span className={HINT}>One per line.</span>
      ) : kind === "json" ? (
        <span className={HINT}>
          Structured content, as JSON. The shape is checked when you save.
        </span>
      ) : null}
    </div>
  );
}

function Required() {
  return (
    <span className="text-ink-faint" title="Needed">
      {" "}
      ·&nbsp;needed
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
