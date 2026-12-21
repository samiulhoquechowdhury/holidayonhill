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
