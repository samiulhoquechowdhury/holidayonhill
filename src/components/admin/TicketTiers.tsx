import { apiFetch } from "@/lib/api";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import {
  deleteTicketTier,
  saveTicketTier,
} from "@/app/admin/(guarded)/content/ticket-actions";

type Tier = {
  id: string;
  name: string;
  price: number;
  description: string;
  remaining: number | null;
  perks: string[];
  sortOrder: number;
};

const LABEL = "text-13 block font-medium text-[var(--office-text)]";
const HINT = "text-12 mt-1 block text-[var(--office-muted)]";
const BOX =
  "text-14 mt-1.5 w-full rounded-lg border border-[var(--office-line)] bg-paper px-3 py-2 text-ink " +
  "outline-none focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10";

/**
 * The tickets on sale for one event, edited where the event is.
 *
 * Each tier is its own small form, saved on its own, with an empty one at
 * the bottom for adding. The event's "from" price follows the cheapest tier
 * automatically, so nobody has to remember to change it in two places.
 */
export async function TicketTiers({ eventId }: { eventId: string }) {
  const result = await apiFetch<Tier[]>(
    `/event-ticket-tiers?eventId=${eventId}&limit=100`,
  );
  const tiers = result.ok ? result.data : [];

  return (
    <section className="mt-8 rounded-xl border border-[var(--office-line)] bg-[var(--office-surface)] p-5 sm:p-6">
      <h2 className="text-15 font-medium text-[var(--office-text)]">
        Tickets{" "}
        <span className="text-[var(--office-muted)] tabular-nums">
          {tiers.length}
        </span>
      </h2>
      <p className="text-13 mt-1 text-[var(--office-muted)]">
        What people can buy, cheapest first. The &ldquo;from&rdquo; price on the
        site follows the cheapest ticket by itself.
      </p>

      {!result.ok ? (
        <p role="alert" className="text-13 mt-4 text-clay-ink">
          The tickets could not be loaded: {result.error.message}
        </p>
      ) : null}

      <div className="mt-5 grid gap-4">
        {tiers.map((tier, index) => (
          <TierForm key={tier.id} eventId={eventId} tier={tier} index={index} />
        ))}
        <TierForm eventId={eventId} index={tiers.length} />
      </div>
    </section>
  );
}

function TierForm({
  eventId,
  tier,
  index,
}: {
  eventId: string;
  tier?: Tier;
  index: number;
}) {
  const id = tier?.id ?? "new";
  return (
    <div className="rounded-lg border border-[var(--office-line)] bg-paper p-4">
      <ActionForm
        action={saveTicketTier}
        hidden={{
          eventId,
          ...(tier ? { tierId: tier.id } : {}),
          sortOrder: String(tier?.sortOrder ?? index),
        }}
        successMessage={tier ? "Saved." : "Ticket added."}
      >
        <p className="text-13 font-medium text-[var(--office-muted)]">
          {tier ? `Ticket ${index + 1}` : "Add a ticket"}
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <label className={LABEL} htmlFor={`tier-name-${id}`}>
            Name
            <input
              id={`tier-name-${id}`}
              name="name"
              defaultValue={tier?.name}
              placeholder="Day pass"
              required
              className={BOX}
            />
          </label>
          <label className={LABEL} htmlFor={`tier-price-${id}`}>
            Price (₹)
            <input
              id={`tier-price-${id}`}
              name="price"
              inputMode="numeric"
              defaultValue={tier?.price}
              placeholder="1200"
              required
              className={BOX}
            />
            <span className={HINT}>0 for free entry.</span>
          </label>
          <label className={LABEL} htmlFor={`tier-left-${id}`}>
            Seats left
            <input
              id={`tier-left-${id}`}
              name="remaining"
              inputMode="numeric"
              defaultValue={tier?.remaining ?? ""}
              placeholder="No limit"
              className={BOX}
            />
            <span className={HINT}>Empty means no limit.</span>
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={LABEL} htmlFor={`tier-desc-${id}`}>
            What it is
            <textarea
              id={`tier-desc-${id}`}
              name="description"
              rows={3}
              defaultValue={tier?.description}
              placeholder="Entry to the venue for one day of the festival."
              className={BOX}
            />
          </label>
          <label className={LABEL} htmlFor={`tier-perks-${id}`}>
            What is included
            <textarea
              id={`tier-perks-${id}`}
              name="perks"
              rows={3}
              defaultValue={tier?.perks.join("\n")}
              placeholder={"One per line\nReserved seating"}
              className={BOX}
            />
          </label>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <SubmitButton variant="solid">
            {tier ? "Save ticket" : "Add ticket"}
          </SubmitButton>
        </div>
      </ActionForm>
      {tier ? (
        <ActionForm
          action={deleteTicketTier}
          hidden={{ eventId, tierId: tier.id }}
          className="mt-2"
        >
          <SubmitButton variant="danger" pendingLabel="Removing…">
            Remove this ticket
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
