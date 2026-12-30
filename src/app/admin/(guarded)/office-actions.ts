"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiFetch } from "@/lib/api";
import { requireOffice, requireOfficeAdmin } from "@/lib/office-session";
import { RESOURCES } from "@/lib/admin-resources";
import { getFields, readForm } from "@/lib/admin-fields";

/**
 * The office's mutations.
 *
 * ## Every one of these re-checks the session
 *
 * `"use server"` publishes each export as an HTTP endpoint anybody can post
 * to with a crafted request. The layout's guard protects *rendering*, not
 * these functions — a signed-out caller cannot see the buttons but can still
 * call what is behind them. So each starts with `requireOffice()` or
 * `requireOfficeAdmin()`.
 *
 * That is a check in front of a check: the API validates the same session and
 * the same role independently. Neither is redundant. This one gives a useful
 * error in the UI; the API's is the one that holds when somebody skips the UI
 * entirely.
 *
 * ## Why these return a result instead of throwing
 *
 * Each is called from a form through `useActionState`, and a thrown error in
 * a server action reaches the client as "an error occurred in the Server
 * Components render" with the message stripped in production. Returning the
 * API's own message means the operator sees "The amount paid cannot be more
 * than the total" rather than a generic failure.
 */

export type ActionResult =
  { ok: true } | { ok: false; error: string; field?: string };

/** Turn an API failure into something worth showing an operator. */
function failed(error: {
  message: string;
  details?: Record<string, string>;
}): ActionResult {
  const field = error.details ? Object.keys(error.details)[0] : undefined;
  return {
    ok: false,
    /*
     * Prefer the field-level message. The top-level one is a category
     * ("Some of the values sent were not valid"); the detail says which value
     * and why, which is the part that lets somebody fix it.
     */
    error: (field && error.details?.[field]) || error.message,
    field,
  };
}

/* ===================================================================== */
/* Bookings                                                              */
/* ===================================================================== */

const paymentSchema = z.object({
  bookingId: z.string().uuid(),
  reference: z.string().min(1),
  /*
   * Parsed from a text field by hand rather than with `z.coerce`.
   *
   * An operator types "1,20,000" or "₹1,20,000" — both are numbers to a
   * person and `Number()` gives NaN for both, so the separators go first.
   * `z.coerce.number()` would also happily accept "" as 0, which would record
   * a zero payment from an empty box.
   *
   * (This app is on zod 4 and the API is on zod 3; `.pipe(z.coerce…)` does
   * not typecheck across that difference. One transform avoids depending on
   * which version is installed here.)
   */
  amount: z.string().transform((raw, ctx) => {
    const cleaned = raw.replace(/[,\s₹]/g, "");
    if (!cleaned) {
      ctx.addIssue({ code: "custom", message: "Enter an amount." });
      return z.NEVER;
    }
    const n = Number(cleaned);
    if (!Number.isInteger(n)) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a whole number of rupees.",
      });
      return z.NEVER;
    }
    return n;
  }),
  method: z.enum(["bank-transfer", "upi", "card", "cash", "other"]),
  externalReference: z.string().max(200).optional(),
  note: z.string().max(2000).optional(),
});

export async function recordPayment(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = paymentSchema.safeParse({
    bookingId: formData.get("bookingId"),
    reference: formData.get("reference"),
    amount: formData.get("amount"),
    method: formData.get("method"),
    externalReference: formData.get("externalReference") || undefined,
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: issue?.message ?? "Check the amount and try again.",
      field: issue?.path[0] as string | undefined,
    };
  }

  const { bookingId, reference, ...body } = parsed.data;

  if (body.amount === 0) {
    return { ok: false, error: "Enter an amount.", field: "amount" };
  }

  const result = await apiFetch(`/bookings/${bookingId}/payments`, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!result.ok) return failed(result.error);

  revalidatePath(`/admin/bookings/${reference}`);
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return { ok: true };
}

const bookingStatusSchema = z.object({
  bookingId: z.string().uuid(),
  reference: z.string().min(1),
  status: z.enum(["pending-payment", "confirmed", "completed", "cancelled"]),
});

export async function setBookingStatus(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = bookingStatusSchema.safeParse({
    bookingId: formData.get("bookingId"),
    reference: formData.get("reference"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "That status is not valid." };

  const result = await apiFetch(`/bookings/${parsed.data.bookingId}`, {
    method: "PATCH",
    body: JSON.stringify({ status: parsed.data.status }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath(`/admin/bookings/${parsed.data.reference}`);
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return { ok: true };
}

export async function setBookingNotes(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const bookingId = String(formData.get("bookingId") ?? "");
  const reference = String(formData.get("reference") ?? "");
  const staffNotes = String(formData.get("staffNotes") ?? "");

  const result = await apiFetch(`/bookings/${bookingId}`, {
    method: "PATCH",
    /* Empty clears the note rather than storing "". */
    body: JSON.stringify({ staffNotes: staffNotes.trim() || null }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath(`/admin/bookings/${reference}`);
  return { ok: true };
}

/* ===================================================================== */
/* Accounts — administrators only                                        */
/* ===================================================================== */

const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["traveller", "staff", "admin"]),
});

export async function setUserRole(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOfficeAdmin();

  const parsed = roleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { ok: false, error: "That role is not valid." };

  const result = await apiFetch(`/users/${parsed.data.userId}`, {
    method: "PATCH",
    body: JSON.stringify({ role: parsed.data.role }),
  });
  /*
   * The API refuses to demote the last active administrator and refuses to
   * let somebody demote themselves. Those messages are written for a person,
   * so they are passed through rather than replaced.
   */
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setUserDisabled(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOfficeAdmin();

  const userId = String(formData.get("userId") ?? "");
  const disabled = formData.get("disabled") === "true";

  const result = await apiFetch(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ disabled }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/users");
  return { ok: true };
}

/* ===================================================================== */
/* Content — administrators only                                         */
/* ===================================================================== */

/**
 * Publish, unpublish or archive one record.
 *
 * `resource` arrives from the form and is checked against a list rather than
 * interpolated into the path as given. Without that, a crafted request could
 * post `resource=../users/<id>` and reach an endpoint this action was never
 * meant to expose.
 */
/*
 * Derived from the resource table rather than written out again.
 *
 * This was a second hand-kept list and it had already drifted: it was missing
 * `vehicles`, which is publishable, so the publish button on the fleet would
 * have been rejected here before it ever reached the API. One list cannot
 * disagree with itself.
 */
const RESOURCE_SLUGS = RESOURCES.map((r) => r.slug) as [string, ...string[]];
const PUBLISHABLE_SLUGS = RESOURCES.filter((r) => r.publishable).map(
  (r) => r.slug,
) as [string, ...string[]];

const publishSchema = z.object({
  resource: z.enum(PUBLISHABLE_SLUGS),
  id: z.string().uuid(),
  action: z.enum(["publish", "unpublish", "archive"]),
});

export async function setPublishState(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOfficeAdmin();

  const parsed = publishSchema.safeParse({
    resource: formData.get("resource"),
    id: formData.get("id"),
    action: formData.get("action"),
  });
  if (!parsed.success) {
    return { ok: false, error: "That is not something this can change." };
  }

  const { resource, id, action } = parsed.data;
  const result = await apiFetch(`/${resource}/${id}/${action}`, {
    method: "POST",
  });
  if (!result.ok) return failed(result.error);

  revalidatePath(`/admin/content/${resource}`);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true };
}

/* ===================================================================== */
/* The inbox: enquiries and trip requests                                */
/* ===================================================================== */

/**
 * These replace the four actions in `src/app/admin/actions.ts`.
 *
 * That file talks to Supabase through `src/lib/enquiries.ts` and
 * `src/lib/trips.ts`, and the Supabase project is gone — the URL in
 * `.env.local` is a placeholder that resolves to nothing. So those two
 * screens were not merely styled differently from the rest of the office,
 * they were reading from a database that does not exist and would have shown
 * an empty inbox however many enquiries had come in.
 *
 * Everything now goes through the same API as bookings, users and content,
 * which means one session check, one audit trail, and one place where "who
 * may change this" is decided.
 */

const triageSchema = z.object({
  id: z.string().uuid(),
  staffNotes: z.string().max(8000).optional(),
});

const enquiryStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "in_progress", "closed"]),
});

const tripStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum([
    "new",
    "in_progress",
    "quoted",
    "confirmed",
    "lost",
    "closed",
  ]),
});

export async function setEnquiryStatus(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = enquiryStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "That status is not valid." };

  const result = await apiFetch(`/enquiries/${parsed.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: parsed.data.status }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
  return { ok: true };
}

export async function setEnquiryNotes(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = triageSchema.safeParse({
    id: formData.get("id"),
    staffNotes: String(formData.get("staffNotes") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "That note is too long." };

  const result = await apiFetch(`/enquiries/${parsed.data.id}`, {
    method: "PATCH",
    /* Empty clears the note rather than storing "". */
    body: JSON.stringify({
      staffNotes: parsed.data.staffNotes?.trim() || null,
    }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/enquiries");
  return { ok: true };
}

export async function setTripStatus(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = tripStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "That status is not valid." };

  const result = await apiFetch(`/trip-requests/${parsed.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: parsed.data.status }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/trips");
  revalidatePath("/admin");
  return { ok: true };
}

export async function setTripNotes(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = triageSchema.safeParse({
    id: formData.get("id"),
    staffNotes: String(formData.get("staffNotes") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: "That note is too long." };

  const result = await apiFetch(`/trip-requests/${parsed.data.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      staffNotes: parsed.data.staffNotes?.trim() || null,
    }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/trips");
  return { ok: true };
}

/* ===================================================================== */
/* Creating and editing records                                          */
/* ===================================================================== */

/**
 * The two halves of a write, sharing everything but the verb.
 *
 * ## Why the field list is fetched on every submit
 *
 * A form post is attacker-controlled: the names, the values and the count of
 * them. So the types used to parse it come from the API — the same
 * descriptors that produced the form — rather than from anything the browser
 * sends alongside. A key not on that list is dropped before the request is
 * built.
 *
 * It costs one extra call per save. That is the right trade for an operation
 * an operator performs a few times a day, and it also means a schema change
 * cannot leave a stale parser behind.
 *
 * ## Why this is a thin wrapper and not a validator
 *
 * It coerces types and refuses obviously empty required fields, because those
 * are the errors worth catching before a round trip. Everything that is
 * actually a *rule* — that a tour's days is its nights plus one, that a
 * price is not negative, that a departure window is the right length — is
 * checked by the API's schemas against the merged record. Re-implementing any
 * of it here would be a second opinion that can disagree with the one that
 * decides.
 */
const writeSchema = z.object({
  resource: z.enum(RESOURCE_SLUGS),
  /*
   * Not a UUID. The planner and copy tables are keyed by a text key -- a
   * state slug, a day-template name -- so this is only ever checked for
   * being a single harmless path segment. The API resolves it.
   */
  id: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[A-Za-z0-9._-]+$/, "That is not a valid identifier."),
});

/**
 * An API field error, said in a way that names the field.
 *
 * `failed()` above shows the detail message alone, which is right for the
 * booking actions: theirs are whole sentences ("The amount paid cannot be
 * more than the total"). A write to a content record is different, because
 * the validators are generated and their messages are often one word. The
 * API replies `{"priceBands.0.fromPax": "Required"}` — accurate, and
 * "Required" on its own tells an operator nothing.
 *
 * So the path is put back in front of the message, but only where that
 * helps: a single-word message, or a nested path. A detail that is already a
 * sentence about a top-level field is left exactly as it is.
 */
function writeFailed(error: {
  message: string;
  details?: Record<string, string>;
}): WriteResult {
  const key = error.details ? Object.keys(error.details)[0] : undefined;
  if (!key || !error.details) return { ok: false, error: error.message };

  const detail = error.details[key]!;
  const nested = key.includes(".");
  const terse = !/\s/.test(detail.trim());

  return {
    ok: false,
    error: nested || terse ? `${fieldPath(key)}: ${detail}` : detail,
    /* Only the leading segment is a form field; the rest is inside its JSON. */
    field: key.split(".")[0],
  };
}

/** `priceBands.0.fromPax` -> `Price bands, entry 1, from pax`. */
function fieldPath(key: string): string {
  const parts = key.split(".").map((part, index) => {
    /* Array indices are zero-based in the payload and one-based to a reader. */
    if (/^\d+$/.test(part)) return `entry ${Number(part) + 1}`;
    const spaced = part
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .toLowerCase();
    return index === 0
      ? spaced.charAt(0).toUpperCase() + spaced.slice(1)
      : spaced;
  });
  return parts.join(", ");
}

export type WriteResult =
  { ok: true; slug?: string } | { ok: false; error: string; field?: string };

export async function createRecord(
  _prev: WriteResult | null,
  formData: FormData,
): Promise<WriteResult> {
  await requireOfficeAdmin();

  const parsed = z
    .object({ resource: z.enum(RESOURCE_SLUGS) })
    .safeParse({ resource: formData.get("resource") });
  if (!parsed.success) {
    return { ok: false, error: "That is not something this can create." };
  }
  const { resource } = parsed.data;

  const described = await getFields(resource);
  if (!described.ok) return writeFailed(described.error);

  const read = readForm(described.data.create, formData);
  if (!read.ok) return { ok: false, error: read.error, field: read.field };

  const result = await apiFetch<{ slug?: string; id?: string }>(
    `/${resource}`,
    {
      method: "POST",
      body: JSON.stringify(read.values),
    },
  );
  if (!result.ok) return writeFailed(result.error);

  revalidatePath(`/admin/content/${resource}`);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, slug: result.data.slug ?? result.data.id };
}

export async function updateRecord(
  _prev: WriteResult | null,
  formData: FormData,
): Promise<WriteResult> {
  await requireOfficeAdmin();

  const parsed = writeSchema.safeParse({
    resource: formData.get("resource"),
    id: formData.get("id"),
  });
  if (!parsed.success) {
    return { ok: false, error: "That is not something this can change." };
  }
  const { resource, id } = parsed.data;

  const described = await getFields(resource);
  if (!described.ok) return writeFailed(described.error);

  const read = readForm(described.data.update, formData);
  if (!read.ok) return { ok: false, error: read.error, field: read.field };

  const result = await apiFetch(`/${resource}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(read.values),
  });
  if (!result.ok) return writeFailed(result.error);

  revalidatePath(`/admin/content/${resource}`);
  refreshPublicSite();
  revalidatePath(`/admin/content/${resource}/${id}`);
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Delete one record, permanently.
 *
 * ## Why this is not the same as unpublishing
 *
 * Unpublish and archive take a record off the site and keep it. This removes
 * the row. The office needs it for the things that should never have existed
 * — a draft begun twice, a café that turned out to be closed, a test row —
 * and for nothing else. Everything that *did* exist and no longer runs should
 * be archived, because its bookings, its audit history and its slug all still
 * mean something.
 *
 * ## What survives it
 *
 * The audit entry the API writes carries the whole row in `before`, so a
 * delete is recoverable by an administrator reading the audit log. That is a
 * recovery path, not an undo button: it is worth saying in the confirm, and
 * not worth relying on.
 *
 * ## Why it redirects instead of returning `{ ok: true }`
 *
 * The page this is called from renders the record. Once the row is gone that
 * page is a 404, so there is nowhere to show a success message; the operator
 * belongs back on the list, which now has one fewer line in it. `redirect`
 * throws, so nothing after it runs.
 */
export async function deleteRecord(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOfficeAdmin();

  const parsed = writeSchema.safeParse({
    resource: formData.get("resource"),
    id: formData.get("id"),
  });
  if (!parsed.success) {
    return { ok: false, error: "That is not something this can delete." };
  }
  const { resource, id } = parsed.data;

  /*
   * The typed-back name must match the record's own. It is checked here as
   * well as in the browser because the browser's copy of it is a hidden
   * field and a crafted post can set both sides of the comparison. The
   * value compared against is the one the API holds.
   */
  const record = await apiFetch<Record<string, unknown>>(`/${resource}/${id}`);
  if (!record.ok) return { ok: false, error: record.error.message };

  const def = RESOURCES.find((r) => r.slug === resource)!;
  const expected = String(record.data[def.titleField] ?? "");
  const typed = String(formData.get("confirm") ?? "").trim();

  if (expected && typed.toLowerCase() !== expected.trim().toLowerCase()) {
    return {
      ok: false,
      field: "confirm",
      error: `Type the ${def.singular}'s name exactly to confirm: ${expected}`,
    };
  }

  const result = await apiFetch(`/${resource}/${id}`, { method: "DELETE" });
  /*
   * The message, not `failed()`.
   *
   * A delete sends no fields, so there is no field for a detail to be
   * about, and `failed()` prefers the first detail over the message. The
   * refusal worth reading here is the top-level sentence — "3 bookings refer
   * to this tour, so it cannot be deleted. Archive it instead".
   */
  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath(`/admin/content/${resource}`);
  refreshPublicSite();
  revalidatePath("/admin");
  redirect(
    `/admin/content/${resource}?deleted=${encodeURIComponent(expected)}`,
  );
}

/* ===================================================================== */
/* BeepDrive                                                             */
/* ===================================================================== */

const rentalStatusSchema = z.object({
  reference: z.string().min(1),
  status: z.enum([
    "pending-payment",
    "confirmed",
    "out",
    "returned",
    "cancelled",
  ]),
});

/**
 * Move a rental along.
 *
 * The API derives the collection and return stamps from the status, so the
 * office sets one thing and gets both — there is no separate "mark collected"
 * button to forget. See the PATCH handler in `api/src/routes/rentals.ts`.
 */
export async function setRentalStatus(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = rentalStatusSchema.safeParse({
    reference: formData.get("reference"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "That status is not valid." };

  const result = await apiFetch(`/rentals/${parsed.data.reference}`, {
    method: "PATCH",
    body: JSON.stringify({ status: parsed.data.status }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/rentals");
  revalidatePath("/admin");
  return { ok: true };
}

const rentalPaymentSchema = z.object({
  reference: z.string().min(1),
  /*
   * The total taken so far, not an amount to add. The API refuses anything
   * above the hire plus the deposit, so a mistyped figure is a 400 naming the
   * ceiling rather than a row that has to be corrected by hand.
   */
  amountPaid: z.coerce.number().int().nonnegative(),
});

export async function recordRentalPayment(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = rentalPaymentSchema.safeParse({
    reference: formData.get("reference"),
    amountPaid: formData.get("amountPaid"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter the total taken so far, in rupees.",
      field: "amountPaid",
    };
  }

  const result = await apiFetch(`/rentals/${parsed.data.reference}`, {
    method: "PATCH",
    body: JSON.stringify({ amountPaid: parsed.data.amountPaid }),
  });
  if (!result.ok) return failed(result.error);

  revalidatePath("/admin/rentals");
  revalidatePath("/admin");
  return { ok: true };
}

/**
 * Throw away every pre-rendered public page after a content write.
 *
 * The public pages are rendered at build time and kept for hours, so an
 * edit in the office — a tour's price, the contact phone — used to reach
 * the site only on the next deploy or when the page aged out. One content
 * row can appear on many pages (the phone is in every footer), so the whole
 * tree is invalidated rather than guessing which paths a row touches. Each
 * page re-renders on its next visit; nothing is rebuilt up front.
 */
function refreshPublicSite() {
  revalidatePath("/", "layout");
}

/* ===================================================================== */
/* BeepDrive availability: taking a bike off the road                    */
/* ===================================================================== */

/**
 * `2027-01-02T18:00` from a `datetime-local` box, as an instant in India.
 * Empty means "not given", which each caller reads its own way: a start of
 * now, or a return of "until further notice".
 */
function istInstant(value: FormDataEntryValue | null): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) return null;
  return `${raw}:00+05:30`;
}

function revalidateFleet() {
  revalidatePath("/admin/rentals/availability");
  revalidatePath("/admin/rentals");
  revalidatePath("/admin");
}

const holdSchema = z.object({
  bikeId: z.string().uuid(),
  units: z.coerce.number().int().min(1),
  reason: z.enum(["service", "repair", "reserved", "other"]),
  note: z.string().max(2000).optional(),
});

export async function takeBikeOffRoad(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();

  const parsed = holdSchema.safeParse({
    bikeId: formData.get("bikeId"),
    units: formData.get("units"),
    reason: formData.get("reason"),
    note: String(formData.get("note") ?? "").trim() || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: "Choose how many and why, then try again." };
  }

  const startsAt = istInstant(formData.get("startsAt"));
  const endsAt = istInstant(formData.get("endsAt"));

  const result = await apiFetch("/rentals/holds", {
    method: "POST",
    body: JSON.stringify({
      ...parsed.data,
      note: parsed.data.note ?? null,
      ...(startsAt ? { startsAt } : {}),
      endsAt,
    }),
  });
  if (!result.ok) return failed(result.error);

  revalidateFleet();
  return { ok: true };
}

export async function releaseBikeHold(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();
  const id = z.string().uuid().safeParse(formData.get("holdId"));
  if (!id.success) return { ok: false, error: "That hold is not valid." };

  const result = await apiFetch(`/rentals/holds/${id.data}/release`, {
    method: "POST",
  });
  if (!result.ok) return failed(result.error);

  revalidateFleet();
  return { ok: true };
}

export async function moveBikeHoldReturn(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();
  const id = z.string().uuid().safeParse(formData.get("holdId"));
  if (!id.success) return { ok: false, error: "That hold is not valid." };

  const result = await apiFetch(`/rentals/holds/${id.data}`, {
    method: "PATCH",
    body: JSON.stringify({ endsAt: istInstant(formData.get("endsAt")) }),
  });
  if (!result.ok) return failed(result.error);

  revalidateFleet();
  return { ok: true };
}
