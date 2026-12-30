import type { ReactNode } from "react";

/**
 * The top of an account screen: a title, one line under it, and room for an
 * action on the right. No hero — this is a tool somebody came to use.
 */
export function AccountHead({
  title,
  intro,
  action,
}: {
  title: string;
  intro?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--ink-hairline)] pb-8">
      <div className="min-w-0">
        <h1 className="text-36 leading-[1.1] lg:text-48">{title}</h1>
        {intro ? (
          <p className="mt-3 max-w-2xl text-16 text-ink-soft">{intro}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
