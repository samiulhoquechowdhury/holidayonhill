"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * An `image` column: the stored path, a preview, an upload, and the library.
 *
 * The value submitted with the form is the hidden input below, holding a
 * path like `/media/<uuid>.webp`. Everything else here only changes that
 * string, so the surrounding form, its server action and the API are
 * unchanged by this control existing — and the path stays typeable by hand,
 * which is how every image on the site is set today.
 */

type MediaRow = {
  id: string;
  path: string;
  alt: string;
  originalFilename: string;
  width: number;
  height: number;
};

const BOX =
  "w-full rounded-md border border-[var(--office-line)] bg-[var(--office-field)] px-3 py-2 text-14";

export function ImageField({
  name,
  label,
  defaultValue,
  required,
  hint,
}: {
  name: string;
  label: string;
  defaultValue: string;
  required?: boolean;
  hint?: string;
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setError(null);
    setBusy(true);
    try {
      /*
       * Alt text defaults to the filename without its extension. It is a
       * poor description and deliberately editable in the library, but it
       * beats the alternative: a required prompt here is the kind of friction
       * that gets answered with a single full stop.
       */
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      const query = new URLSearchParams({ alt, filename: file.name });
      const response = await fetch(`/api/admin/media?${query}`, {
        method: "POST",
        headers: { "content-type": file.type },
        body: file,
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "That upload did not work.");
        return;
      }
      setValue(payload.data.path);
      setOpen(false);
    } catch {
      setError("The upload could not be sent. Check your connection.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <label htmlFor={id} className="text-13 mb-1 block font-medium">
        {label}
        {required ? <span aria-hidden> *</span> : null}
      </label>

      {/* What the form actually submits. */}
      <input type="hidden" name={name} value={value} />

      <div className="flex items-start gap-3">
        <Preview path={value} />

        <div className="min-w-0 flex-1">
          <input
            id={id}
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="/media/… or leave empty"
            className={`${BOX} text-13 font-mono`}
          />

          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="text-13 rounded-md border border-[var(--office-line)] px-3 py-1.5 disabled:opacity-50"
            >
              {busy ? "Uploading…" : "Upload"}
            </button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="text-13 rounded-md border border-[var(--office-line)] px-3 py-1.5"
            >
              {open ? "Close library" : "Choose from library"}
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => setValue("")}
                className="text-13 rounded-md border border-[var(--office-line)] px-3 py-1.5"
              >
                Clear
              </button>
            ) : null}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />

          {error ? (
            <p role="alert" className="text-13 mt-2 text-[var(--office-bad)]">
              {error}
            </p>
          ) : null}
          {hint ? (
            <span className="mt-1 block text-12 text-[var(--office-faint)]">
              {hint}
            </span>
          ) : null}
        </div>
      </div>

      {open ? <Library onPick={(p) => (setValue(p), setOpen(false))} /> : null}
    </div>
  );
}

/**
 * A plain `<img>`, not `next/image`.
 *
 * The custom loader rewrites `/media/x.webp` to a pre-sized bucket, and a
 * freshly uploaded file's buckets are written but not yet known to this
 * component. More to the point, a thumbnail in an internal tool is not worth
 * a layout-shift budget. A broken path shows as a broken box, which is the
 * correct feedback when someone mistypes one.
 */
function Preview({ path }: { path: string }) {
  if (!path)
    return (
      <div className="text-11 grid size-20 shrink-0 place-items-center rounded-md border border-dashed border-[var(--office-line)] text-[var(--office-faint)]">
        none
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={path}
      alt=""
      className="size-20 shrink-0 rounded-md border border-[var(--office-line)] object-cover"
    />
  );
}

function Library({ onPick }: { onPick: (path: string) => void }) {
  const [rows, setRows] = useState<MediaRow[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetch(`/api/admin/media?limit=60&q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((payload) => {
          if (!cancelled) setRows(payload.data ?? []);
        })
        .catch(() => {
          if (!cancelled) setRows([]);
        });
      // Debounced so typing does not fire a request per keystroke.
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  return (
    <div className="mt-3 rounded-md border border-[var(--office-line)] p-3">
      <input
        type="search"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search by filename or alt text"
        className={BOX}
      />
      {rows === null ? (
        <p className="text-13 mt-3 text-[var(--office-faint)]">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-13 mt-3 text-[var(--office-faint)]">
          Nothing in the library yet. Upload an image and it appears here.
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => onPick(row.path)}
                title={`${row.originalFilename} — ${row.width}×${row.height}`}
                className="block w-full overflow-hidden rounded-md border border-[var(--office-line)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={row.path}
                  alt={row.alt}
                  className="aspect-square w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
