import "server-only";

import { apiFetch } from "@/lib/api";

/**
 * The shape of a record, as the API describes it.
 *
 * Mirrors `api/src/lib/fields.ts`. It is a duplicated type rather than a
 * shared one for the same reason `src/lib/db/schema.ts` duplicates the four
 * auth tables: the two packages resolve different installs of their
 * dependencies and the types do not unify across them. Nine lines of type is
 * a cheap price, and it is checked by the round trip — a kind the API starts
 * sending that this does not know renders as a plain text box rather than
 * breaking, which is the right failure.
 */
export type FieldKind =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "enum"
  | "stringList"
  | "enumList"
  | "json"
  | "date";

export type FieldDescriptor = {
  key: string;
  label: string;
  kind: FieldKind;
  required: boolean;
  nullable: boolean;
  options?: string[];
};

/**
 * What may be created, and what may be changed.
 *
 * They differ: `updateSchema` omits the column a record is addressed by on
 * the key-based planner tables, because a PATCH that renamed the key would
 * move the row rather than edit it.
 */
export async function getFields(resource: string) {
  return apiFetch<{ create: FieldDescriptor[]; update: FieldDescriptor[] }>(
    `/${resource}/fields`,
  );
}

/**
 * Turn a submitted form back into the JSON the API expects.
 *
 * Driven by the descriptors the API itself just sent, never by anything the
 * browser claims about a field's type: a form post is attacker-controlled, so
 * the list of fields and their kinds is fetched server-side on every submit.
 * A key not in that list is dropped rather than forwarded — the API's
 * `.strict()` schemas would reject it anyway, but with a worse message.
 */
export function readForm(
  fields: FieldDescriptor[],
  formData: FormData,
):
  | { ok: true; values: Record<string, unknown> }
  | { ok: false; error: string; field: string } {
  const values: Record<string, unknown> = {};

  for (const field of fields) {
    const { key, kind } = field;

    if (kind === "enumList") {
      /* Checkboxes sharing a name: absent means none were ticked. */
      values[key] = formData.getAll(key).map(String).filter(Boolean);
      continue;
    }

    if (kind === "boolean") {
      /* An unchecked box sends nothing at all, which is false, not absent. */
      values[key] = formData.get(key) === "on";
      continue;
    }

    const raw = formData.get(key);
    /*
     * Genuinely absent, as opposed to present and empty. On a PATCH this is
     * what lets a partial form leave a field alone instead of blanking it.
     */
    if (raw === null) continue;

    const text = String(raw).trim();

    if (text === "") {
      if (field.required) {
        return { ok: false, error: `${field.label} is needed.`, field: key };
      }
      /*
       * Empty means null where the column allows it, and is left out
       * entirely where it does not — so a column with a default keeps its
       * default rather than being written as an empty string.
       */
      if (field.nullable) values[key] = null;
      continue;
    }

    switch (kind) {
      case "number": {
        /* An operator types "1,20,000" or "₹1,20,000"; both are numbers. */
        const n = Number(text.replace(/[₹,\s]/g, ""));
        if (!Number.isFinite(n)) {
          return {
            ok: false,
            error: `${field.label} must be a number.`,
            field: key,
          };
        }
        values[key] = n;
        break;
      }
      case "stringList":
        /* One per line. Blank lines are spacing, not empty entries. */
        values[key] = text
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        break;
      case "json":
        try {
          values[key] = JSON.parse(text);
        } catch {
          return {
            ok: false,
            error: `${field.label} is not valid JSON. Check the brackets and the commas.`,
            field: key,
          };
        }
        break;
      default:
        values[key] = text;
    }
  }

  return { ok: true, values };
}
