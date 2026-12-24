"use client";

import { useEffect, useState } from "react";
import {
  Field,
  FieldSet,
  TextInput,
  TextArea,
  SelectInput,
} from "@/components/primitives/Field";
import { Button } from "@/components/primitives/Button";
import { Chip } from "@/components/primitives/Chip";
import { PARTNER_KINDS } from "./kinds";
import { submitPartnerEnquiry } from "./actions";

/**
 * The offer form.
 *
 * ## Why it is short
 *
 * Six fields. A long application form filters for patience rather than for
 * a good house, and the people this page is addressed to are often filling
 * it in on a phone on a weak connection. Everything else we need — rooms,
 * rates, photographs, whether the road reaches the door — is a conversation,
 * and the conversation starts faster if this does not try to pre-empt it.
 *
 * ## Why the kind is a select and not free text
 *
 * It is written into the enquiry and the office reads these in bulk. Free
 * text would give six spellings of "homestay" within a month. The list is
 * the same one the page argues for, imported rather than retyped — see
 * `kinds.ts`.
 *
 * ## Why "sent" waits for the write
 *
 * The same rule as `ContactForm`, and for the same reason: telling somebody
 * their offer has been received when no row exists is the one failure worth
 * being slow to avoid. Every outcome other than a successful write says
 * plainly that it did not arrive.
 */
export function PartnerForm({
  contact,
  /** Pre-selects a kind when the page's cards link in with `?kind=`. */
  initialKind = "",
}: {
  contact: { email: string; phone: string };
  initialKind?: string;
}) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState<"unconfigured" | "failed" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    kind: PARTNER_KINDS.some((k) => k.id === initialKind) ? initialKind : "",
    place: "",
    message: "",
  });

  function set(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  /* After the commit, or the new `aria-invalid` is not in the DOM yet. */
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    const found: Record<string, string> = {};
    if (values.name.trim().length < 2) found.name = "Tell us what to call you.";
    if (!values.email.includes("@"))
      found.email = "We need an email to reply to.";
    if (!values.kind)
      found.kind = "Pick the closest one — we will sort it out.";
    if (values.message.trim().length < 20)
      found.message =
        "A couple of sentences at least — where it is, and what there is.";
    setErrors(found);
    setFailed(null);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    const label =
      PARTNER_KINDS.find((k) => k.id === values.kind)?.label ?? values.kind;
    const result = await submitPartnerEnquiry({
      ...values,
      kind: label,
    }).catch(() => ({ ok: false, reason: "failed" }) as const);
    setSending(false);

    if (result.ok) {
      setSent(true);
      return;
    }
    if (result.reason === "invalid") {
      setErrors(result.errors);
      return;
    }
    setFailed(result.reason === "unconfigured" ? "unconfigured" : "failed");
  }

  if (sent) {
    return (
      <div className="max-w-xl">
        <Chip tone="sage">Offer received</Chip>
        <h2 className="mt-6 text-36">We have it.</h2>
        <p className="mt-5 text-18 text-ink-soft">
          Someone will read it properly and reply within a few working days —
          longer than we take over a trip enquiry, because this one gets read by
          a person who can actually say yes.
        </p>
        <p className="mt-5 text-16 text-ink-soft">
          If it is a house or a campsite, having a few photographs ready will
          speed up what comes next. No need to send them now.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-3xl">
      <FieldSet legend="About you">
        <Field id="p-name" label="Name" required error={errors.name}>
          <TextInput
            id="p-name"
            autoComplete="name"
            value={values.name}
            error={errors.name}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>
        <Field id="p-email" label="Email" required error={errors.email}>
          <TextInput
            id="p-email"
            type="email"
            autoComplete="email"
            value={values.email}
            error={errors.email}
            onChange={(event) => set("email", event.target.value)}
          />
        </Field>
        <Field id="p-phone" label="Mobile" hint="Optional, but faster.">
          <TextInput
            id="p-phone"
            type="tel"
            autoComplete="tel"
            hasHint
            value={values.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
        </Field>
        <Field
          id="p-place"
          label="Where you are"
          hint="A town or a district is enough."
        >
          <TextInput
            id="p-place"
            hasHint
            value={values.place}
            onChange={(event) => set("place", event.target.value)}
          />
        </Field>
      </FieldSet>

      <FieldSet legend="What you have" className="mt-14">
        <Field
          id="p-kind"
          label="What you are offering"
          required
          error={errors.kind}
          className="sm:col-span-2"
        >
          <SelectInput
            id="p-kind"
            value={values.kind}
            error={errors.kind}
            onChange={(event) => set("kind", event.target.value)}
          >
            <option value="">Choose one</option>
            {PARTNER_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field
          id="p-message"
          label="Tell us about it"
          required
          error={errors.message}
          hint="How many rooms or bikes, how far from the nearest road, what you already do, and anything that makes it unusual."
          className="sm:col-span-2"
        >
          <TextArea
            id="p-message"
            hasHint
            value={values.message}
            error={errors.message}
            onChange={(event) => set("message", event.target.value)}
          />
        </Field>
      </FieldSet>

      <div className="mt-12 border-t border-[var(--ink-hairline)] pt-8">
        {failed ? (
          <p
            role="alert"
            className="mb-6 max-w-prose rounded-[var(--radius-input)] border border-clay bg-sand px-4 py-3 text-16 text-ink"
          >
            That did not send, and we would rather tell you than pretend. Email{" "}
            <a
              href={`mailto:${contact.email}`}
              className="underline underline-offset-4"
            >
              {contact.email}
            </a>{" "}
            or call{" "}
            <a
              href={`tel:${contact.phone.replace(/\s+/g, "")}`}
              className="underline underline-offset-4"
            >
              {contact.phone}
            </a>
            {failed === "failed" ? " — or try again in a moment." : "."}
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" disabled={sending}>
          {sending ? "Sending…" : "Send this to us"}
        </Button>
        <p className="mt-4 max-w-prose text-14 text-ink-soft">
          Nothing is binding. We will come and see it before either of us agrees
          to anything.
        </p>
      </div>
    </form>
  );
}
