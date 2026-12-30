"use client";

import { useRef, useState } from "react";

/**
 * A date box that reads like the rest of the form.
 *
 * The browser's own `<input type="date">` shows "mm/dd/yyyy" until something
 * is picked, in the US order, with a calendar glyph that differs on every
 * platform. This keeps the native input — so a phone still opens its own
 * date wheel and the value still posts with the form — but lays it invisibly
 * over a box that says "Add a date" or "Tue 30 Dec". A click anywhere on the
 * box opens the picker, not only on the little icon.
 *
 * Controlled when `value` is passed (the booking flow), uncontrolled with
 * `defaultValue` (the plain GET search form).
 */
export function DateField({
  name,
  label,
  value,
  defaultValue,
  min,
  onChange,
  placeholder = "Add a date",
  variant = "box",
  ariaLabel,
}: {
  name?: string;
  label?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  onChange?: (iso: string) => void;
  placeholder?: string;
  /** `box`: a full-height field with a label. `pill`: a small chip. */
  variant?: "box" | "pill";
  ariaLabel?: string;
}) {
  const [own, setOwn] = useState(defaultValue ?? "");
  const current = value ?? own;
  const ref = useRef<HTMLInputElement>(null);

  const open = () => {
    const input = ref.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  };

  const input = (
    <input
      ref={ref}
      type="date"
      name={name}
      min={min}
      value={current}
      onChange={(e) => {
        const v = e.currentTarget.value;
        if (value === undefined) setOwn(v);
        if (v) onChange?.(v);
      }}
      onClick={(e) => {
        e.preventDefault();
        open();
      }}
      aria-label={ariaLabel ?? label}
      className="absolute inset-0 size-full cursor-pointer opacity-0"
    />
  );

  if (variant === "pill") {
    return (
      <span
        className={`press relative inline-flex h-11 w-fit items-center gap-2 rounded-full border px-4 text-14 transition-colors focus-within:border-ink ${
          current
            ? "border-transparent bg-ink font-medium text-paper"
            : "border-line hover:border-line-strong bg-paper text-ink"
        }`}
      >
        <CalendarIcon />
        {current ? pretty(current) : placeholder}
        {input}
      </span>
    );
  }

  return (
    <span className="border-line hover:border-line-strong relative flex h-16 w-full items-center gap-3 rounded-[1.1rem] border bg-paper px-4 transition-colors focus-within:border-ink">
      <span className="min-w-0 flex-1">
        {label ? (
          <span className="block text-[0.68rem] leading-none font-semibold tracking-[0.14em] text-ink-faint uppercase">
            {label}
          </span>
        ) : null}
        <span
          className={`text-15 mt-1.5 block truncate leading-tight ${current ? "font-medium text-ink" : "text-ink-faint"}`}
        >
          {current ? pretty(current) : placeholder}
        </span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-ink-soft">
        <CalendarIcon />
      </span>
      {input}
    </span>
  );
}

/** "2026-12-30" → "Wed 30 Dec". Built from parts, so no time zone moves it. */
function pretty(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[1.1rem]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}
