import type { EventCategory, StateSlug } from "@/content/types";

/** What the events index needs of an event — the page sends nothing else. */
export type EventSummary = {
  slug: string;
  name: string;
  strapline: string;
  state: StateSlug;
  stateName: string;
  venue: string;
  locality: string;
  startDate: string;
  endDate: string;
  category: EventCategory;
  fromPrice: number;
  image: string;
  imageAlt: string;
};

export const CATEGORY_LABEL: Record<EventCategory, string> = {
  festival: "Festival",
  music: "Music",
  culture: "Culture",
  sport: "Sport",
  food: "Food",
};
