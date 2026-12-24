/**
 * Who we work with.
 *
 * Shared by the page and the form so the cards somebody reads and the
 * options they then choose from cannot disagree. That is the whole reason
 * this is a module and not two lists: a seventh kind added to the page and
 * forgotten in the select would be an invitation with no way to accept it.
 *
 * Hard-coded rather than in Postgres, matching `/about`'s principles. These
 * are the page's argument, not a catalogue — each one is a paragraph written
 * to be read in order, and changing the set is a change to what the business
 * does, which is a deploy either way. If the office starts wanting to add
 * kinds on its own, this is the thing to move into a table.
 */
export type PartnerKind = {
  /** Stable, and what gets written into the enquiry. */
  id: string;
  label: string;
  /** What we are actually asking for, in one or two sentences. */
  copy: string;
  /** What they get, said plainly. No percentages — those are negotiated. */
  terms: string;
};

export const PARTNER_KINDS: PartnerKind[] = [
  {
    id: "homestay",
    label: "A homestay or a guest house",
    copy: "A room or two in a house somebody actually lives in, anywhere in the eight states. Rural is more use to us than central — our travellers are not looking for a hotel.",
    terms:
      "You set your own rates and we do not ask you to discount them. You keep the right to refuse any booking.",
  },
  {
    id: "guide",
    label: "Guiding in your own state",
    copy: "Guides who are from the state they guide in, and who know one thing properly — birds, a river, a weaving village, the war history — rather than a little of everything.",
    terms:
      "Paid per day, agreed before the trip. We do not take a cut of anything you are tipped.",
  },
  {
    id: "driver",
    label: "A vehicle and a driver",
    copy: "Well-kept vehicles with a driver who knows hill roads in the monsoon. The support truck on an expedition is as important as the bikes.",
    terms:
      "Paid per trip, fuel settled separately. We pay within a week of the trip ending, not at the end of the season.",
  },
  {
    id: "motorcycle",
    label: "Motorcycles to rent out",
    copy: "Maintained bikes for expeditions and for self-ride hire — and the mechanic who maintains them, if that is also you.",
    terms:
      "We cover damage beyond fair wear. Your bikes are not sub-let to anyone we have not ridden with.",
  },
  {
    id: "kitchen",
    label: "A kitchen, a café or a cook",
    copy: "Somewhere to eat that is worth planning a day around, or a cook who will lay a table for a group on a night they are already nearby.",
    terms:
      "Booked as part of an itinerary, confirmed with numbers a week ahead. We do not ask for exclusivity.",
  },
  {
    id: "campsite",
    label: "Land for a campsite",
    copy: "A field, a riverbank or a ridge with permission to pitch on it, and water within reach. Remote is the point.",
    terms:
      "A fee per night per party, agreed with you. We leave the ground as we found it and will say so in writing.",
  },
];
