"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The web address, filled in from the name as it is typed.
 *
 * Somebody typing "Kaziranga and the Brahmaputra" should not then have to
 * work out that the address is `kaziranga-and-the-brahmaputra`, and the
 * mistakes they make when they do — a capital letter, a space, an ampersand —
 * are rejected by the API after the rest of the form is already filled in.
 *
 * ## Only while creating
 *
 * On an edit the box is left alone entirely. The slug of something already
 * published is in links, in somebody's bookmarks, and in Google's index;
 * quietly rewriting it because an operator fixed a typo in the title would
 * break all three. Renaming the address stays a deliberate act, which is what
 * the hint under the box has always said.
 *
 * ## It stops as soon as the operator disagrees
 *
 * The moment somebody edits the address themselves, the link to the name is
 * dropped for the rest of the form's life — including if they then go back
 * and change the name. An auto-fill that overwrites a deliberate choice is
 * worse than none, because the operator has no way to say "no, this one".
 *
 * Clearing the box back to empty restores the link, so there is a way back
 * from a mistake without reloading the page.
 *
 * ## Why it listens to the DOM rather than lifting state up
 *
 * The name and the address are separate fields in a generated form; making
 * them share React state would mean every field in every office form became
 * controlled, re-rendering a thirty-field form on each keystroke, so that two
 * of them could talk to each other.
 *
 * Instead this finds the name input in its own form by id and listens to it.
 * The cost is a `useEffect` and an assumption about the id, which is set two
 * lines away in `RecordFields`; the benefit is that nothing else about the
 * form has to change, and it still submits with JavaScript switched off — the
 * box is a plain input that somebody can type the address into themselves.
 */
export function SlugField({
  name,
  id,
  label,
  required,
  hint,
  defaultValue,
  /** The field this follows: `title` on a tour, `name` on a homestay. */
  sourceIds,
  className,
  labelClassName,
  hintClassName,
}: {
  name: string;
  id: string;
  label: string;
  required: boolean;
  hint?: string;
  defaultValue: string;
  sourceIds: string[];
  className: string;
  labelClassName: string;
  hintClassName: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  /*
   * Whether the address is still following the name. It starts following only
   * when the box is empty — on a form reopened after a failed submit the
   * value the operator typed is already there and must not be overwritten.
   */
  const following = useRef(defaultValue === "");

  /* Only for the note under the box; the behaviour is driven by the ref, so
     that a keystroke does not depend on a re-render having happened. */
  const [auto, setAuto] = useState(defaultValue === "");

  useEffect(() => {
    const box = input.current;
    if (!box) return;

    const form = box.form;
    if (!form) return;

    const sources = sourceIds
      .map((sourceId) => form.querySelector<HTMLInputElement>(`#${sourceId}`))
      .filter((el): el is HTMLInputElement => el !== null);

    if (sources.length === 0) return;

    const onSourceInput = (event: Event) => {
      if (!following.current) return;
      const value = (event.target as HTMLInputElement).value;
      box.value = slugify(value);
    };

    /*
     * Typing in the address box breaks the link; emptying it restores it.
     * `input` rather than `change` so it reacts as it happens rather than on
     * blur, and so a paste counts.
     */
    const onSlugInput = () => {
      const nowFollowing = box.value === "";
      following.current = nowFollowing;
      setAuto(nowFollowing);
    };

    for (const source of sources) {
      source.addEventListener("input", onSourceInput);
    }
    box.addEventListener("input", onSlugInput);

    return () => {
      for (const source of sources) {
        source.removeEventListener("input", onSourceInput);
      }
      box.removeEventListener("input", onSlugInput);
    };
  }, [sourceIds]);

  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
        {required ? (
          <span className="text-[var(--color-clay-ink)]" title="Needed">
            {" "}
            *
          </span>
        ) : null}
      </label>

      <input
        ref={input}
        id={id}
        name={name}
        type="text"
        defaultValue={defaultValue}
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        aria-describedby={`${id}-hint`}
        className={className}
      />

      <span id={`${id}-hint`} className={hintClassName}>
        {hint}{" "}
        {auto ? (
          <span className="text-[var(--office-faint)]">
            Being filled in from the name — type here to set your own.
          </span>
        ) : (
          <span className="text-[var(--office-faint)]">
            Empty this box to go back to following the name.
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * "Kaziranga & the Brahmaputra!" -> "kaziranga-the-brahmaputra".
 *
 * Accents are decomposed and their marks dropped rather than mapped by hand,
 * so "café" becomes "cafe" and not "caf". Everything that is then not a
 * letter, a digit or a dash becomes a dash, runs of dashes collapse, and the
 * ends are trimmed — so a trailing space while somebody is still typing does
 * not leave a dangling dash in the box.
 *
 * Apostrophes are removed rather than turned into dashes, so "Dylan's Café"
 * is `dylans-cafe` and not `dylan-s-cafe`. Both straight and curly, because a
 * name pasted out of Word or a phone has the curly one and the operator
 * cannot see the difference. Everything else that is not a letter or a digit
 * does become a dash, which is the behaviour that reads correctly for the
 * ampersands and commas names actually contain.
 *
 * Deliberately not clever about stop words. Dropping "and" or "the" would
 * make the address differ from the name in a way nobody asked for, and the
 * operator can always edit it.
 */
function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}
