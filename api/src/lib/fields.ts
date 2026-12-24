import { getTableColumns } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { ZodTypeAny } from "zod";

/**
 * What a form needs to know about a resource, derived rather than declared.
 *
 * ## Why derived
 *
 * Sixteen resources with twenty-odd fields each is three hundred-odd field
 * declarations to hand-write and then keep in step with the schema. The
 * fourth copy would disagree with the first about whether `singleSupplement`
 * is optional, and nothing would catch it.
 *
 * Everything a form needs is already stated twice, authoritatively:
 *
 *  - **Drizzle** says what a column *is* — text, integer, boolean, an enum
 *    and its members, an array and its element type, JSONB.
 *  - **The zod schema** says what may be *sent* — `createSchema` omits the
 *    server-owned columns, and `updateSchema` additionally omits the key a
 *    record is addressed by, because renaming a slug through a PATCH would
 *    silently break every link to it.
 *
 * So the editable fields are the schema's keys and their types are the
 * table's columns. Neither can drift from the thing the API actually
 * enforces, because they *are* that thing.
 *
 * ## What this deliberately does not try to be
 *
 * A form generator that understands a tour's nineteen-day itinerary. That
 * column is JSONB holding an array of objects, and it is offered as JSON,
 * validated on save. A JSON field for structured content is honest about
 * what it is; a fabricated nested editor that silently drops a key a day
 * object happens to carry would not be.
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
  /** Must be filled in: the column rejects null and has no default. */
  required: boolean;
  /**
   * The column accepts null, so an empty box means "clear this" rather than
   * "set this to the empty string".
   *
   * The distinction is load-bearing: a homestay with no `fromPrice` means
   * "ask us", and a homestay with a `fromPrice` of 0 means free. Writing an
   * empty box as the empty string or zero would turn the first into the
   * second.
   */
  nullable: boolean;
  /** Members, for `enum` and `enumList`. */
  options?: string[];
};

/*
 * Long-form text, which wants a box rather than a line.
 *
 * A heuristic on the field name, because Postgres has one `text` type and
 * cannot tell a café's name from its three-paragraph introduction. Getting it
 * wrong costs an operator a cramped input, not data — so a name list is
 * better than a column of its own on sixteen tables.
 */
const LONG_TEXT =
  /^(intro|blurb|summary|answer|note|description|excerpt|strapline|body|question|ridingExperience|meetingPoint|bestTime|tagline|gateway)$/;

/**
 * Initialisms that are read as letters, which a naive humaniser turns into
 * "i l p".
 *
 * Units are deliberately absent: `distanceKm` reads "Distance km", not
 * "Distance KM", because km is a word in lower case and not an initialism.
 */
const ACRONYMS = new Set(["ilp", "pap", "id", "url", "faq", "gst", "pan"]);

export function humanise(key: string): string {
  const words = key
    /* fromPrice -> from Price; requiresILP -> requires ILP */
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_]+/)
    .filter(Boolean);

  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      if (index === 0) return word.charAt(0).toUpperCase() + word.slice(1);
      return lower;
    })
    .join(" ");
}

type AnyCol = {
  dataType: string;
  columnType: string;
  notNull: boolean;
  hasDefault: boolean;
  enumValues?: string[];
  baseColumn?: { columnType: string; enumValues?: string[] };
};

function kindOf(column: AnyCol): FieldKind {
  switch (column.dataType) {
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "json":
      return "json";
    case "date":
      return "date";
    case "array":
      /* A text[] is a list of lines; a state_slug[] is a set of choices. */
      return column.baseColumn?.enumValues ? "enumList" : "stringList";
    default:
      return column.enumValues ? "enum" : "text";
  }
}

/**
 * The fields a form may send, in the table's own column order.
 *
 * Column order is deliberate: the schema files group related columns
 * together — identity, then the numbers, then the prose, then the flags — so
 * the table's order is already a sensible form order, and it stays right when
 * somebody adds a column.
 */
/**
 * The object inside a refined schema.
 *
 * Three of the create schemas end in `.superRefine(...)` to enforce an
 * invariant across fields — that a tour's `days` is its `nights` plus one,
 * that a departure window is the right length. `.refine` and `.superRefine`
 * return a `ZodEffects` *wrapping* the object, and a `ZodEffects` has no
 * `.shape`.
 *
 * Read naively that is not an error, which is the dangerous part: it looks
 * like a schema with no fields, so the form renders empty and the resource
 * silently becomes uneditable. Tours, the biggest table in the app, did
 * exactly that.
 */
function objectShape(schema: ZodTypeAny): Record<string, unknown> | undefined {
  let current: unknown = schema;
  /* Bounded: a handful of wrappers at most, and never a cycle. */
  for (let depth = 0; depth < 10; depth += 1) {
    const shape = (current as { shape?: Record<string, unknown> }).shape;
    if (shape) return shape;
    const inner = (
      current as { _def?: { schema?: unknown; innerType?: unknown } }
    )._def;
    const next = inner?.schema ?? inner?.innerType;
    if (!next) return undefined;
    current = next;
  }
  return undefined;
}

export function describeFields(
  table: PgTable,
  schema: ZodTypeAny,
): FieldDescriptor[] {
  const shape = objectShape(schema);
  if (!shape) return [];

  const columns = getTableColumns(table) as unknown as Record<string, AnyCol>;
  const fields: FieldDescriptor[] = [];

  for (const [key, column] of Object.entries(columns)) {
    /* The schema is the gate: a key it does not accept is not offered. */
    if (!(key in shape)) continue;

    const kind = kindOf(column);
    fields.push({
      key,
      label: humanise(key),
      kind: kind === "text" && LONG_TEXT.test(key) ? "textarea" : kind,
      /*
       * A column with a default is never required of the operator — the
       * database fills it. `status` and `sortOrder` are the common case.
       */
      required: column.notNull && !column.hasDefault,
      nullable: !column.notNull,
      options: column.enumValues ?? column.baseColumn?.enumValues,
    });
  }

  return fields;
}
