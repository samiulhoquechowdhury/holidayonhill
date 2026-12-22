import Link from "next/link";
import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { SectionShell } from "@/components/layout/SectionShell";
import { Reveal } from "@/components/layout/Reveal";
import { Media } from "@/components/primitives/Media";

import { getJournalPosts } from "@/lib/content-db";
import { formatMedium } from "@/lib/date";
import { journalShots } from "@/config/showcase";

export const metadata: Metadata = {
  alternates: { canonical: "/journal" },
  title: "Journal",
  description:
    "Writing about travelling in Northeast India — when to go, how permits work, and what a support truck actually carries.",
};

export default async function JournalPage() {
  const [lead, ...rest] = await getJournalPosts();

  return (
    <>
      <PageHero
        eyebrow="Journal"
        title="Worth reading before you book"
        accent="reading"
        image={journalShots[0]}
        intro="Practical writing about the region, from people who run trips in it. No listicles."
        tint="sand"
        region="sikkim"
      />

      <SectionShell tint="paper">
        {/* Lead article, given the space it deserves. */}
        <Reveal>
          <article className="group grid gap-8 lg:grid-cols-2 lg:gap-16">
            {/* The headline links to the same post — this image link stays
                out of the tab order rather than duplicating it. */}
            <Link
              href={`/journal/${lead.slug}`}
              aria-hidden="true"
              tabIndex={-1}
              className="block overflow-hidden rounded-[var(--radius-media)]"
            >
              <Media
                alt={lead.heroAlt}
                src={lead.image}
                seed={`journal-${lead.slug}`}
                region={lead.region}
                aspect="3/2"
                priority
                sizes="(max-width: 1024px) 100vw, 620px"
                imageClassName="transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-105"
              />
            </Link>
            <div className="lg:self-center">
              <p className="u-label text-ink-soft">
                {lead.tag} · {formatMedium(lead.publishedAt)} ·{" "}
                {lead.readingMinutes} min read
              </p>
              <h2 className="mt-4 text-36 lg:text-48">
                <Link href={`/journal/${lead.slug}`}>{lead.title}</Link>
              </h2>
              <p className="mt-5 max-w-xl text-18 text-ink-soft">
                {lead.excerpt}
              </p>
            </div>
          </article>
        </Reveal>

        <ul className="mt-20 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {rest.map((post, index) => (
            <li key={post.slug}>
              <Reveal delay={Math.min(index, 3) * 0.05}>
                <article className="group">
                  <Link href={`/journal/${post.slug}`} className="block">
                    <div className="overflow-hidden rounded-[var(--radius-card)]">
                      <Media
                        alt={post.heroAlt}
                        src={post.image}
                        seed={`journal-${post.slug}`}
                        region={post.region}
                        aspect="1/1"
                        sizes="(max-width: 640px) 50vw, 25vw"
                        imageClassName="transition-transform duration-[var(--dur-image)] ease-brand motion-safe:group-hover:scale-105"
                      />
                    </div>
                    <p className="u-label mt-3 truncate text-ink-faint sm:mt-4">
                      {post.tag} · {formatMedium(post.publishedAt)}
                    </p>
                    <h3 className="mt-1.5 text-16 leading-snug group-hover:underline sm:text-18">
                      {post.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-14 text-ink-soft max-sm:hidden">
                      {post.excerpt}
                    </p>
                    <p className="u-label mt-2 text-ink-faint">
                      {post.readingMinutes} min read
                    </p>
                  </Link>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </SectionShell>
    </>
  );
}
