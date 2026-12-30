import Link from "next/link";

/** A page's top matter. One shape, so every page's heading sits identically. */
export function PageHead({
  eyebrow,
  title,
  intro,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
}) {
  return (
    /*
     * The same entrance as the hero, staggered, so arriving on an inner
     * page feels like the same site rather than a jump cut. CSS animation
     * rather than the observer — this is always above the fold, and a
     * reveal that depends on script would flash here.
     */
    <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-10 sm:pt-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-0 -z-10 h-[30rem] w-[40rem] max-w-full"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--color-beep) 12%, transparent), transparent)",
        }}
      />
      {eyebrow ? (
        <p className="rise eyebrow text-ink-soft">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--color-beep)] shadow-[0_0_10px_var(--color-beep)]"
          />
          {eyebrow}
        </p>
      ) : null}
      <h1
        className="rise display mt-5 text-[clamp(3rem,8vw,6.5rem)] text-balance"
        style={{ animationDelay: "70ms" }}
      >
        {title}
      </h1>
      {intro ? (
        <p
          className="rise mt-6 max-w-2xl text-16 text-ink-soft sm:text-18"
          style={{ animationDelay: "140ms" }}
        >
          {intro}
        </p>
      ) : null}
    </div>
  );
}

export function Section({
  title,
  intro,
  children,
  tight,
}: {
  title?: string;
  intro?: string;
  children: React.ReactNode;
  tight?: boolean;
}) {
  return (
    <section className={`mx-auto max-w-6xl px-5 ${tight ? "py-8" : "py-14"}`}>
      {title ? <h2 className="display text-[2.25rem]">{title}</h2> : null}
      {intro ? (
        <p className="text-15 mt-2 max-w-2xl text-ink-soft">{intro}</p>
      ) : null}
      <div className={title || intro ? "mt-7" : ""}>{children}</div>
    </section>
  );
}

export function Button({
  href,
  children,
  tone = "solid",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  tone?: "solid" | "outline";
  className?: string;
}) {
  /*
   * Pills rather than the old rounded rectangles, to match the nav and the
   * hero. One radius token across the three places a button appears is the
   * difference between a site and a set of pages.
   */
  const base =
    "press text-15 inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] px-6 py-3 font-medium";
  const tones = {
    solid:
      "bg-[var(--color-beep)] text-night font-semibold hover:bg-ink hover:text-paper",
    outline: "border border-line-strong text-ink hover:bg-sunken",
  };
  return (
    <Link href={href} className={`${base} ${tones[tone]} ${className}`}>
      {children}
    </Link>
  );
}

/** Something went wrong upstream, said without replacing the page. */
export function LoadError({
  what,
  message,
}: {
  what: string;
  message: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-[var(--radius-card)] border border-[var(--color-flag)] bg-[var(--color-flag-wash)] px-5 py-4"
    >
      <p className="text-15">
        <strong className="font-semibold">We could not load {what}.</strong>{" "}
        <span className="text-ink-soft">{message}</span>
      </p>
      <p className="mt-2 text-14 text-ink-soft">
        Give us a ring and we will sort it out over the phone.
      </p>
    </div>
  );
}
