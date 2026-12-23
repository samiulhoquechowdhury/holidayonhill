import type { Metadata } from "next";
import { PageHead } from "@/components/Bits";
import { BIKE_STOCK, SCENES, type StockPhoto } from "@/config/stock";
import { creditLine } from "@/lib/photo";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Who took the photographs on this site, and under what licence.",
  alternates: { canonical: "/credits" },
};

/**
 * Every stock photograph on the site, its photographer and its licence.
 *
 * Commons licences marked BY require this; Pexels and CC0 do not, and are
 * credited anyway. A bike whose own photograph has been uploaded no longer
 * uses its stand-in, but the credit stays listed until the file is removed.
 */
/** Brand spellings a slug cannot carry: "TVS", "6G", "XPulse". */
const MODEL: Record<string, string> = {
  "honda-activa-6g": "Honda Activa 6G",
  "tvs-jupiter-125": "TVS Jupiter 125",
  "hero-splendor-plus": "Hero Splendor Plus",
  "bajaj-pulsar-125": "Bajaj Pulsar 125",
  "royal-enfield-classic-350": "Royal Enfield Classic 350",
  "royal-enfield-meteor-350": "Royal Enfield Meteor 350",
  "royal-enfield-himalayan-450": "Royal Enfield Himalayan 450",
  "hero-xpulse-200": "Hero XPulse 200",
  "ola-s1-pro": "Ola S1 Pro",
};

export default function CreditsPage() {
  const rows: { use: string; p: StockPhoto }[] = [
    ...Object.entries(BIKE_STOCK).map(([slug, p]) => ({
      use: MODEL[slug] ?? slug.replace(/-/g, " "),
      p,
    })),
    ...Object.values(SCENES).map((p) => ({ use: "Scene", p })),
  ];

  return (
    <>
      <PageHead
        eyebrow="Credits"
        title="Photographs"
        intro="Until we have photographed our own fleet, these stand in for it. Each bike photo is of the same model you will be riding."
      />
      <div className="mx-auto max-w-6xl px-5 pb-12">
        <ul className="border-line border-t">
          {rows.map(({ use, p }) => (
            <li
              key={p.file}
              className="border-line grid gap-1 border-b py-4 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-6"
            >
              <span className="text-14 font-medium">{use}</span>
              <span className="text-14 text-ink-soft">{p.alt}</span>
              <a
                href={p.source}
                rel="noopener noreferrer"
                target="_blank"
                className="text-13 text-ink-faint underline-offset-4 hover:text-ink hover:underline"
              >
                {creditLine(p)}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
