"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/lib/api";
import { requireOffice } from "@/lib/office-session";
import type { ActionResult } from "../office-actions";

/**
 * Ticket tiers for one event, edited on the event's own page.
 *
 * After every change the event's "from" price is set to its cheapest tier,
 * so the price on the events page can never disagree with the tickets
 * actually on sale. An event with no tiers keeps whatever was typed.
 */

const money = z.string().transform((raw, ctx) => {
  const cleaned = raw.replace(/[,\s₹]/g, "");
  const n = Number(cleaned);
  if (!cleaned || !Number.isInteger(n) || n < 0) {
    ctx.addIssue({
      code: "custom",
      message: "Enter the price in whole rupees, 0 for free.",
    });
    return z.NEVER;
  }
  return n;
});

const tierSchema = z.object({
  eventId: z.string().uuid(),
  tierId: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Give the ticket a name.").max(120),
  price: money,
  description: z.string().trim().max(1000),
  remaining: z.string().transform((raw, ctx) => {
    const cleaned = raw.replace(/[,\s]/g, "");
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (!Number.isInteger(n) || n < 0) {
      ctx.addIssue({
        code: "custom",
        message: "Seats left must be a whole number, or empty for no limit.",
      });
      return z.NEVER;
    }
    return n;
  }),
  perks: z.string().transform((raw) =>
    raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  ),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

type Tier = { id: string; price: number };

async function syncFromPrice(eventId: string) {
  const tiers = await apiFetch<Tier[]>(
    `/event-ticket-tiers?eventId=${eventId}&limit=100`,
  );
  if (!tiers.ok || tiers.data.length === 0) return;
  const cheapest = Math.min(...tiers.data.map((t) => t.price));
  await apiFetch(`/events/${eventId}`, {
    method: "PATCH",
    body: JSON.stringify({ fromPrice: cheapest }),
  });
}

function refresh(eventId: string) {
  revalidatePath(`/admin/content/events/${eventId}`);
  revalidatePath("/", "layout");
}

export async function saveTicketTier(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();
  const parsed = tierSchema.safeParse({
    eventId: formData.get("eventId"),
    tierId: formData.get("tierId") || undefined,
    name: formData.get("name") ?? "",
    price: formData.get("price") ?? "",
    description: formData.get("description") ?? "",
    remaining: formData.get("remaining") ?? "",
    perks: formData.get("perks") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the ticket.",
    };
  }
  const { tierId, eventId, ...body } = parsed.data;
  const result = tierId
    ? await apiFetch(`/event-ticket-tiers/${tierId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      })
    : await apiFetch(`/event-ticket-tiers`, {
        method: "POST",
        body: JSON.stringify({ ...body, eventId }),
      });
  if (!result.ok) return { ok: false, error: result.error.message };

  await syncFromPrice(eventId);
  refresh(eventId);
  return { ok: true };
}

export async function deleteTicketTier(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOffice();
  const ids = z
    .object({ eventId: z.string().uuid(), tierId: z.string().uuid() })
    .safeParse({
      eventId: formData.get("eventId"),
      tierId: formData.get("tierId"),
    });
  if (!ids.success)
    return { ok: false, error: "That ticket could not be found." };

  const result = await apiFetch(`/event-ticket-tiers/${ids.data.tierId}`, {
    method: "DELETE",
  });
  if (!result.ok) return { ok: false, error: result.error.message };

  await syncFromPrice(ids.data.eventId);
  refresh(ids.data.eventId);
  return { ok: true };
}
