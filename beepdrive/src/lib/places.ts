/**
 * Where people actually ride these.
 *
 * Distances and times are from Guwahati, by road, on a two-wheeler — which is
 * not the same as a car's time and not the same as a mapping app's, both of
 * which assume you do not stop. They are stated as ranges for that reason.
 *
 * `permit` is the one fact here with a consequence: Arunachal Pradesh needs an
 * Inner Line Permit, and somebody who sets off without one is turned back at
 * the checkpoint after a day's riding. It is a property of the state, which is
 * why it is recorded per place rather than per bike.
 */
export type Place = {
  name: string;
  state: string;
  km: number;
  hours: string;
  note: string;
  /** Null where none is needed. */
  permit: string | null;
  /**
   * A photograph of the place, when there is a real one.
   *
   * Empty on purpose. The destination cards are designed to stand without
   * one, and a stock waterfall is a picture of somewhere else. Drop a path
   * in here — `/media/…` from the admin's library, or a file under
   * `public/` — and the card on the homepage picks it up.
   */
  image?: string;
};

/** `Dawki and Shnongpdeng` -> `dawki-and-shnongpdeng`, for `/places#…`. */
export function placeId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const PLACES: Place[] = [
  {
    name: "Shillong",
    state: "Meghalaya",
    km: 100,
    hours: "3–4 hours",
    note: "The climb out of the plains starts about an hour in. Good tarmac most of the way, and busy at weekends.",
    permit: null,
  },
  {
    name: "Cherrapunji",
    state: "Meghalaya",
    km: 150,
    hours: "4–5 hours",
    note: "Past Shillong and down towards the Bangladesh plain. Rain is the whole point of the place — go expecting it.",
    permit: null,
  },
  {
    name: "Kaziranga",
    state: "Assam",
    km: 230,
    hours: "5–6 hours",
    note: "Flat, fast and straight along NH-27. A long day on a 110cc scooter; an easy one on anything bigger.",
    permit: null,
  },
  {
    name: "Dawki and Shnongpdeng",
    state: "Meghalaya",
    km: 175,
    hours: "5–6 hours",
    note: "Clear water and a lot of switchbacks in the last hour. Leave early — you do not want the descent in the dark.",
    permit: null,
  },
  {
    name: "Majuli",
    state: "Assam",
    km: 350,
    hours: "8–9 hours, plus the ferry",
    note: "The bike goes on the ferry from Nimati Ghat. Check the last crossing before you set off, not after.",
    permit: null,
  },
  {
    name: "Tawang",
    state: "Arunachal Pradesh",
    km: 450,
    hours: "2 days, honestly",
    note: "Sela Pass is 4,170m and the road to it is the reason people hire a Himalayan. Do not try it in one push.",
    permit: "Inner Line Permit",
  },
  {
    name: "Ziro",
    state: "Arunachal Pradesh",
    km: 400,
    hours: "10–12 hours",
    note: "A valley worth the ride even outside festival week. The last 100km are slow.",
    permit: "Inner Line Permit",
  },
];
