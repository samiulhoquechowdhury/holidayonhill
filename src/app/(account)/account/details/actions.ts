"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/lib/api";

export type DetailsResult =
  { ok: true } | { ok: false; error: string; field?: "name" | "phone" } | null;

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(200),
  phone: z
    .string()
    .trim()
    .max(40, "That is longer than a phone number.")
    .transform((v) => (v ? v : null)),
});

/**
 * Save the traveller's name and phone.
 *
 * Through the API's `PATCH /account`, which writes the audit entry and only
 * ever touches the signed-in user's own row. These are the details every
 * booking form fills itself in with.
 */
export async function saveDetails(
  _prev: DetailsResult,
  form: FormData,
): Promise<DetailsResult> {
  const parsed = schema.safeParse({
    name: form.get("name") ?? "",
    phone: form.get("phone") ?? "",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: issue?.message ?? "Check the details and try again.",
      field: issue?.path[0] as "name" | "phone" | undefined,
    };
  }

  const result = await apiFetch("/account", {
    method: "PATCH",
    body: JSON.stringify(parsed.data),
  });
  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath("/account", "layout");
  return { ok: true };
}
