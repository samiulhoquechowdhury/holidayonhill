"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Chrome";
import { site } from "@/config/site";

/**
 * The booking flow's header: home, a promise, help, and the way out.
 *
 * "Exit" goes back to the bike being booked rather than to the homepage, so
 * leaving the flow is a step back and not a restart.
 */
export function FlowHeader() {
  const pathname = usePathname();
  const slug = /^\/book\/([^/]+)/.exec(pathname)?.[1];
  const exit = slug ? `/fleet/${slug}` : "/";

  return (
    <header className="border-line bg-canvas/80 sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="press text-bone flex items-center gap-2"
          aria-label={`${site.name} home`}
        >
          <Logo size={32} />
          <span className="text-15 hidden font-[family-name:var(--font-display)] font-semibold tracking-[-0.03em] sm:inline">
            Beep<span className="text-[var(--color-beep)]">Drive</span>
          </span>
        </Link>

        <p className="mx-auto hidden items-center gap-2 text-12 text-ink-soft md:flex">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 text-[var(--color-beep)]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          Nothing is charged online — you pay on collection
        </p>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <a
            href={`https://wa.me/${site.contact.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="press border-line text-13 hover:border-line-strong flex h-10 items-center gap-2 rounded-full border px-3.5 text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4"
              fill="currentColor"
            >
              <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.7-.1 1.3z" />
            </svg>
            <span className="max-sm:sr-only">Help</span>
          </a>
          <Link
            href={exit}
            className="press border-line text-13 hover:border-line-strong flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-ink-soft hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            Exit
          </Link>
        </div>
      </div>
    </header>
  );
}
