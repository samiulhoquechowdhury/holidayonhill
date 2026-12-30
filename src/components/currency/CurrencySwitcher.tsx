"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CURRENCIES, currencyMeta } from "@/lib/fx";
import { useCurrency } from "./CurrencyProvider";
import { cn } from "@/lib/cn";

/**
 * The currency control: a pill, and a panel of currencies under it.
 *
 * ## Why it is no longer a native `<select>`
 *
 * It was one, on the grounds that thirteen words did not need a custom
 * control. The client found it generic — the open list is the browser's
 * grey menu, the one piece of the header that does not look like this site
 * — and asked for it to match. So the panel is drawn here, in the site's
 * plate, radius and type, with each currency's symbol and name beside its
 * code so the choice is readable rather than thirteen acronyms.
 *
 * ## What it keeps from the native control
 *
 * The listbox pattern: the trigger is a button with `aria-haspopup` and
 * `aria-expanded`; the panel is `role="listbox"` with `aria-activedescendant`
 * tracking the highlighted option. Arrow keys, Home and End move, Enter and
 * Space choose, Escape and Tab close, and typing a letter jumps to the next
 * code starting with it. Focus returns to the pill on close. A click outside
 * closes it.
 *
 * It renders nothing at all when rates are unavailable: the site then shows
 * rupees, which is the real price.
 */
export function CurrencySwitcher({
  className,
  align = "end",
}: {
  className?: string;
  /** Which edge of the pill the panel lines up with. */
  align?: "start" | "end";
}) {
  const { code, setCode, available, updated } = useCurrency();
  /* Generated: this renders twice, in the header and in the menu drawer. */
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIndex = Math.max(
    0,
    CURRENCIES.findIndex((c) => c.code === code),
  );

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  /* Keep the highlighted option in view as the arrows move it. */
  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`${id}-opt-${active}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  if (!available) return null;

  const current = currencyMeta(code);

  const openAt = (index: number) => {
    setActive(index);
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    const picked = CURRENCIES[index];
    if (picked) setCode(picked.code);
    close();
  };

  const onButtonKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openAt(selectedIndex);
    }
  };

  const onListKey = (event: KeyboardEvent) => {
    const last = CURRENCIES.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        break;
      case "Escape":
        event.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default: {
        /* Type-ahead: the next code starting with the letter pressed. */
        if (event.key.length !== 1) return;
        const letter = event.key.toUpperCase();
        for (let step = 1; step <= CURRENCIES.length; step += 1) {
          const index = (active + step) % CURRENCIES.length;
          if (CURRENCIES[index]!.code.startsWith(letter)) {
            setActive(index);
            break;
          }
        }
      }
    }
  };

  return (
    <span
      ref={rootRef}
      className={cn("relative inline-flex shrink-0", className)}
    >
      <button
        ref={buttonRef}
        type="button"
        data-currency-switcher=""
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`Show prices in: ${current.label} (${current.code})`}
        onClick={() => (open ? close() : openAt(selectedIndex))}
        onKeyDown={onButtonKey}
        className={cn(
          /* Sized to `--plate-h`, a sibling of the account control. */
          "u-label group inline-flex h-[var(--plate-h)] cursor-pointer items-center gap-2.5 pr-3.5 pl-4",
          "rounded-[var(--radius-control)] border text-ink-soft",
          "transition-[border-color,background-color,color] duration-[var(--dur-micro)] ease-brand",
          "hover:border-[var(--ink-hairline-strong)] hover:bg-[rgb(46_42_36/0.035)] hover:text-ink",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage",
          open
            ? "border-[var(--ink-hairline-strong)] bg-[rgb(46_42_36/0.035)] text-ink"
            : "border-[var(--ink-hairline)]",
        )}
      >
        <span aria-hidden="true" className="text-ink-faint normal-case">
          {current.symbol}
        </span>
        {current.code}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={cn(
            "size-3.5 text-ink-faint transition-transform duration-[var(--dur-micro)] ease-brand",
            open && "rotate-180",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 9 7 7 7-7" />
        </svg>
      </button>

      <div
        className={cn(
          "absolute top-[calc(100%+0.5rem)] z-50 w-[18.5rem] origin-top overflow-hidden",
          "rounded-[var(--radius-card)] border border-[var(--ink-hairline)] bg-paper shadow-[var(--shadow-plate-lift)]",
          "transition-[opacity,transform] duration-[var(--dur-micro)] ease-brand",
          align === "end" ? "right-0" : "left-0",
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-1 opacity-0",
        )}
      >
        <p className="u-label border-b border-[var(--ink-hairline)] px-5 pt-4 pb-3 text-ink-faint">
          Show prices in
        </p>

        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label="Show prices in"
          aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
          onKeyDown={onListKey}
          /*
           * `data-lenis-prevent`: the site's smooth scroll takes every wheel
           * event on the page, so without it the list never scrolled and the
           * page moved under it. `overscroll-contain` stops the page taking
           * over at the list's ends on touch.
           */
          data-lenis-prevent=""
          className="u-scrollbar-slim max-h-[min(22rem,60vh)] overflow-y-auto overscroll-contain p-1.5 outline-none"
        >
          {CURRENCIES.map((currency, index) => {
            const selected = currency.code === code;
            const highlighted = index === active;
            return (
              <li
                key={currency.code}
                id={`${id}-opt-${index}`}
                role="option"
                aria-selected={selected}
                onClick={() => choose(index)}
                onPointerMove={() => setActive(index)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-[calc(var(--radius-card)-0.5rem)] px-3.5",
                  highlighted && "bg-shell",
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid h-8 min-w-8 place-items-center rounded-full border border-[var(--ink-hairline)] px-1.5 text-14 text-ink-soft"
                >
                  {currency.symbol}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="u-label block text-ink">
                    {currency.code}
                  </span>
                  <span className="block truncate text-14 text-ink-faint">
                    {currency.label}
                  </span>
                </span>
                {selected ? (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4 shrink-0 text-clay-ink"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                ) : null}
              </li>
            );
          })}
        </ul>

        <p className="border-t border-[var(--ink-hairline)] px-5 py-3.5 text-14 leading-[1.5] text-ink-faint">
          Indicative only — every price is charged in rupees.
          {updated ? ` Rates from ${updated}.` : ""}
        </p>
      </div>
    </span>
  );
}

/**
 * The attribution and the caveat, for the footer.
 *
 * Two separate obligations met in one line. The provider's free tier requires
 * a link back — the same condition OpenStreetMap's tiles carry — and the
 * business needs it said in writing that a converted figure is not a quote.
 * Neither belongs in a tooltip only.
 */
export function CurrencyNote({ className }: { className?: string }) {
  const { available, updated, code } = useCurrency();

  if (!available || code === "INR") return null;

  return (
    <p className={cn("text-14 text-ink-faint", className)}>
      Prices are quoted and charged in Indian rupees. Amounts shown in {code}{" "}
      are indicative only, converted at a rate published
      {updated ? ` ${updated}` : ""} by{" "}
      <a
        href="https://www.exchangerate-api.com"
        rel="noopener noreferrer"
        target="_blank"
        className="underline underline-offset-4 hover:text-ink"
      >
        exchangerate-api.com
      </a>
      . The amount your bank charges will differ.
    </p>
  );
}
