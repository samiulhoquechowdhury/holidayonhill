import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBike } from "@/lib/fleet";
import { firstSlot, parseRange } from "@/lib/dates";
import { bikePhoto } from "@/lib/photo";
import { BookingFlow } from "@/components/book/BookingFlow";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBike(slug);
  return {
    title: result.ok ? `Book the ${result.data.name}` : "Book a bike",
    /* A step in a form, not a page anybody should land on from a search. */
    robots: { index: false, follow: true },
  };
}

/**
 * Booking one bike. The flow itself is `BookingFlow`; this reads the bike
 * and any dates carried from a search, so they are not asked twice.
 */
export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const result = await getBike(slug);
  if (!result.ok || result.data.status !== "published") notFound();

  const bike = result.data;
  const photo = bikePhoto(bike);

  return (
    <BookingFlow
      bike={bike}
      photo={
        photo ? { src: photo.small, alt: photo.alt, focus: photo.focus } : null
      }
      initial={parseRange(sp.from, sp.to)}
      first={firstSlot()}
    />
  );
}
