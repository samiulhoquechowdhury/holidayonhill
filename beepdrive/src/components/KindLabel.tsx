"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES, type Category } from "@/lib/fleet";

/**
 * The visible text of the search form's kind box.
 *
 * The real `<select>` lies invisibly over the box (so the native list opens
 * and the value posts with the form); this follows whatever it is set to.
 */
export function KindLabel({
  kinds,
  value,
}: {
  kinds: Category[];
  value?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [kind, setKind] = useState(value ?? "");

  useEffect(() => {
    const select = ref.current
      ?.closest("label")
      ?.querySelector<HTMLSelectElement>("select");
    if (!select) return;
    const on = () => setKind(select.value);
    select.addEventListener("change", on);
    return () => select.removeEventListener("change", on);
  }, []);

  const label =
    CATEGORIES.find((c) => c.value === kind && kinds.includes(c.value))
      ?.label ?? "Any bike";
  return <span ref={ref}>{label}</span>;
}
