import type { Metadata } from "next";
import Link from "next/link";
import { PLACES, placeId } from "@/lib/places";
import { PageHead, Section, Button } from "@/components/Bits";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Where to go",
  description:
    "Rides out of Guwahati — Shillong, Cherrapunji, Kaziranga, Dawki, Majuli, Tawang and Ziro — with distances, realistic times on a bike, and which ones need a permit.",
  alternates: { canonical: "/places" },
};

/**
 * Rides out of the city.
 *
 * Every time is a range, and some of them are longer than a mapping app will
 * tell you. That is deliberate: the app's estimate assumes a car that does not
 * stop, and the difference is how somebody ends up on Sela Pass at dusk.
 */
export default function PlacesPage() {
  const needPermit = PLACES.filter((p) => p.permit !== null);

  return (
    <>
      <PageHead
        eyebrow="From Guwahati"
        title="Where to go"
        intro="Distances by road and honest times on a two-wheeler. Where a permit is needed, it says so — and we can help you get one."
      />

      <Section tight>
        <ul className="grid gap-4">
          {PLACES.map((place) => (
            <li
              key={place.name}
              id={placeId(place.name)}
              className="border-line rounded-[var(--radius-card)] border p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-22 font-semibold">{place.name}</h2>
                <p className="tnum text-14 text-ink-soft">
                  {place.km} km · {place.hours}
                </p>
              </div>
              <p className="text-13 mt-0.5 text-ink-faint">{place.state}</p>
              <p className="text-15 mt-3 text-ink-soft">{place.note}</p>
              {place.permit ? (
                <p className="text-13 mt-3 inline-block rounded-full bg-[var(--color-flag-wash)] px-3 py-1 font-medium text-[var(--color-flag)]">
                  Needs an {place.permit}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="About those permits">
        <div className="text-15 grid max-w-2xl gap-3 text-ink-soft">
          <p>
            {needPermit.map((p) => p.name).join(" and ")} are in Arunachal
            Pradesh, and an Indian citizen needs an{" "}
            <strong className="text-ink">Inner Line Permit</strong> to enter the
            state. It is applied for online, costs a few hundred rupees, and
            takes a day or two.
          </p>
          <p>
            Get it before you set off. The checkpoint is at the state border and
            there is no talking your way through it after eight hours of riding.
          </p>
          <p>
            Tell us where you are heading when you book and we will say what you
            need and point you at the right form.
          </p>
        </div>
        <p className="mt-7 flex flex-wrap gap-3">
          <Button href="/fleet">Pick a bike for it</Button>
          <Button href="/contact" tone="outline">
            Ask us about a route
          </Button>
        </p>
      </Section>

      <Section tight>
        <p className="rounded-[var(--radius-card)] bg-shell px-5 py-4 text-14 text-ink-soft">
          Riding to a mountain pass on a scooter is possible and not advisable.
          If you are going past Bomdila, hire something with suspension —{" "}
          <Link
            href="/fleet?kind=adventure"
            className="underline underline-offset-4 hover:text-ink"
          >
            the adventure bikes
          </Link>{" "}
          exist for this. Ask {site.name} if you are unsure; we would rather
          talk you into the right machine than rescue the wrong one.
        </p>
      </Section>
    </>
  );
}
