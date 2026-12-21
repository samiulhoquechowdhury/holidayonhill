/**
 * BeepDrive, in one place.
 *
 * The contact details and the address are the only facts on this site that
 * are not read from the database, because they are the business itself rather
 * than its catalogue. Everything a customer can be charged for comes from the
 * API.
 */
export const site = {
  name: "BeepDrive",
  tagline: "Self-drive two-wheelers in Guwahati",
  description:
    "Hire a scooter, a commuter or a Royal Enfield in Guwahati, by the day, the week or the month. Delivered to your door, your hotel or the airport.",

  /*
   * Set from the environment on Railway so that a preview deployment does not
   * advertise the production domain in its canonicals and its sitemap. The
   * fallback is the real one, which is what a local build should assume.
   */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://beepdrive.in",

  city: "Guwahati",
  state: "Assam",

  contact: {
    /*
     * Placeholders until the client confirms the BeepDrive line. They are
     * deliberately obvious rather than plausible: a wrong-looking number is
     * a question, and a plausible wrong number is a customer calling a
     * stranger.
     */
    phone: "+91 00000 00000",
    whatsapp: "910000000000",
    email: "hello@beepdrive.in",
    address: "Guwahati, Assam 781038",
  },

  /** The one deposit rule that is not per-bike. */
  documents: ["A valid driving licence", "Aadhaar card, or a passport"],
} as const;

/**
 * Is the phone number a real one yet?
 *
 * The header wants a "Call us" and a WhatsApp button, the way every rental
 * site has. Both would be dialling `+91 00000 00000` today. A button that
 * looks like it rings the office and rings nothing is the most expensive
 * kind of broken — somebody taps it at the moment they had decided to book.
 *
 * So the contact actions are gated on this, and appear on their own the
 * moment a real number is set in `contact` above. Nothing else needs
 * changing, and nobody has to remember to re-enable them.
 *
 * The test: does the *national* number — the ten digits after `+91` — have
 * a digit that is not zero? A real Indian mobile cannot be all zeros.
 *
 * The country code has to come off first. The first version of this tested
 * the whole string for any non-zero digit, and the 9 and the 1 in `+91`
 * satisfied it — so the placeholder passed as real and the live site showed
 * Call and WhatsApp buttons dialling `+910000000000`.
 */
export const hasRealPhone = /[1-9]/.test(
  site.contact.phone.replace(/[^\d]/g, "").replace(/^91(?=\d{10}$)/, ""),
);

/** Digits only, for `tel:` and `wa.me`. */
export const phoneHref = `tel:${site.contact.phone.replace(/[^+\d]/g, "")}`;
export const whatsappHref = `https://wa.me/${site.contact.whatsapp}`;
