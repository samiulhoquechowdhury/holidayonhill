import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  findResource,
  RESOURCES,
  type ResourceField,
} from "@/lib/admin-resources";
import { formatINR } from "@/lib/currency";
import {
  PageHeading,
  DataTable,
  Row,
  Cell,
  NameCell,
  StatusPill,
  LoadError,
  FilterBar,
  FilterLink,
  SearchField,
} from "@/components/admin/Shell";
import { ActionForm, IconAction } from "@/components/admin/ActionForm";
import { Icon } from "@/components/admin/icons";
import { setPublishState } from "../../office-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ resource: string }>;
}): Promise<Metadata> {
  const { resource } = await params;
  const def = findResource(resource);
  return {
    title: def ? def.title : "Content",
    robots: { index: false, follow: false, nocache: true },
  };
}

/**
 * One editable resource, listed.
 *
 * ## Why one page serves all fifteen
 *
 * The API exposes every catalogue table through the same seven endpoints, and
 * `admin-resources.ts` says what each one is called and which fields belong
 * in a list. So this page is written once. Fifteen copies would differ on
 * details that matter — whether `?q=` is preserved across a publish, whether
 * the status filter is honoured — and the differences would be invisible.
 *
 * ## Why `resource` is looked up and never interpolated
 *
 * `findResource` returns undefined for anything not on the list, and this
 * 404s. Passing the segment straight into the API path would let
 * `/admin/content/users` render the accounts table from a page staff can
 * reach, and `../` sequences reach further still.
 *
 * ## What this does not do
 *
 * Create and edit whole records. The forms for that are per-resource by
 * nature — a tour has a nineteen-day itinerary editor, a café has a sentence
 * — and a generic field-by-field form over twenty-nine columns is worse than
 * none. What is here is the part that is genuinely common: find a record, see
 * its state, change whether it is live.
 */
export default async function AdminResourceListPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ q?: string; status?: string; deleted?: string }>;
}) {
  const { resource } = await params;
  const { q, status, deleted } = await searchParams;

  const def = findResource(resource);
  if (!def) notFound();

  const query = new URLSearchParams({ limit: "200" });
  if (q) query.set("q", q);
  /*
   * Default to every state, including drafts and archived. This is the
   * office's list: a draft the client started yesterday is exactly what they
   * come here to find, and the API only returns drafts to staff anyway.
   */
  query.set("status", status ?? "draft,published,archived");

  const result = await apiFetch<Record<string, unknown>[]>(
    `/${def.slug}?${query}`,
  );

  if (!result.ok) {
    return (
      <>
        <PageHeading
          title={def.title}
          back={{ href: "/admin/content", label: "Content" }}
        />
        <LoadError
          what={def.title.toLowerCase()}
          message={result.error.message}
          details={result.error.details}
        />
      </>
    );
  }

  const rows = result.data;
  const total =
    (result.meta as { total?: number } | undefined)?.total ?? rows.length;
  const drafts = rows.filter((r) => r.status === "draft").length;

  return (
    <>
      <PageHeading
        title={def.title}
        intro={def.blurb}
        count={`${total} ${total === 1 ? def.singular : `${def.singular}s`}${
          def.publishable && drafts > 0 ? ` · ${drafts} in draft` : ""
        }`}
        back={{ href: "/admin/content", label: "Content" }}
      >
        <Link
          href={`/admin/content/${def.slug}/new`}
          className="text-13 inline-flex min-h-8 items-center rounded-md bg-[var(--office-accent)] px-3 text-[var(--office-accent-on)] transition-opacity hover:opacity-90"
        >
          New {def.singular}
        </Link>
      </PageHeading>

      {/*
       * `?deleted=` is set by the redirect after a delete. The record it
       * names is gone, so there is no page left to say so on, and a list
       * that silently lost a line leaves the operator wondering whether the
       * button worked. The name is rendered as text, never as a link.
       */}
      {deleted ? (
        <p
          role="status"
          className="text-13 mb-4 rounded-md border border-[var(--office-line)] bg-[var(--office-sunken)] px-3 py-2 text-[var(--office-muted)]"
        >
          Deleted {deleted.slice(0, 120)}.
        </p>
      ) : null}

      {def.publishable ? (
        <FilterBar>
          <FilterLink href={`/admin/content/${def.slug}`} active={!status}>
            All
          </FilterLink>
          <FilterLink
            href={`/admin/content/${def.slug}?status=published`}
            active={status === "published"}
          >
            Live
          </FilterLink>
          <FilterLink
            href={`/admin/content/${def.slug}?status=draft`}
            active={status === "draft"}
          >
            Draft
          </FilterLink>
          <FilterLink
            href={`/admin/content/${def.slug}?status=archived`}
            active={status === "archived"}
          >
            Archived
          </FilterLink>
          <SearchField
            action={`/admin/content/${def.slug}`}
            defaultValue={q}
            placeholder={`Search ${def.title.toLowerCase()}`}
            hidden={{ status }}
          />
        </FilterBar>
      ) : null}

      <DataTable
        columns={[
          { label: "Name" },
          ...def.columns.map((c) => ({
            label: c.label,
            numeric: c.numeric,
          })),
          ...(def.publishable ? [{ label: "State" }] : []),
          { label: "Change" },
        ]}
        empty={
          q
            ? { title: `No ${def.singular}s match that search.` }
            : {
                title: `No ${def.singular}s yet.`,
                hint: "A new record starts as a draft, invisible to the public until you publish it.",
              }
        }
      >
        {rows.map((row, i) => {
          const id = String(row.id ?? row.key ?? row.place ?? row.state ?? i);
          const slug = typeof row.slug === "string" ? row.slug : null;
          const name = String(row[def.titleField] ?? "—");
          const state = typeof row.status === "string" ? row.status : null;

          return (
            <Row key={id}>
              {/*
                Name and slug on one line. Stacked — with a "view" link under
                them — this cell was three lines tall and every row came out
                at 72px, which showed six of forty-seven tours on a laptop.
                The slug is secondary text beside the name; the link to the
                live page moved to the actions column, where the other
                controls are.
              */}
              {/*
                The name opens the record for editing, which is what an
                operator in a content list is almost always here to do. The
                live page is still one click away: from the edit screen, and
                from the link in the actions column beside it.
              */}
              <NameCell
                label="Name"
                title={name}
                secondary={slug}
                href={`/admin/content/${def.slug}/${id}`}
              />

              {def.columns.map((c) => (
                <Cell key={c.key} label={c.label} numeric={c.numeric}>
                  {renderValue(row[c.key], c)}
                </Cell>
              ))}

              {def.publishable ? (
                <Cell label="State">
                  {state ? <StatusPill status={state} /> : "—"}
                </Cell>
              ) : null}

              <Cell label="Change" tight>
                <div className="flex flex-nowrap items-center gap-1.5">
                  <Link
                    href={`/admin/content/${def.slug}/${id}`}
                    aria-label={`Edit ${name}`}
                    title="Edit"
                    className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--office-line-strong)] text-[var(--office-muted)] transition-colors hover:border-[var(--office-text)] hover:text-[var(--office-text)]"
                  >
                    <Icon name="pencil" size={16} />
                  </Link>

                  {def.publicPath && slug && state === "published" ? (
                    <Link
                      href={def.publicPath(slug)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`View ${name} on the site`}
                      title="View on the site"
                      className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--office-line-strong)] text-[var(--office-muted)] transition-colors hover:border-[var(--office-text)] hover:text-[var(--office-text)]"
                    >
                      <Icon name="external" size={16} />
                    </Link>
                  ) : null}

                  {def.publishable ? (
                    <>
                      {state !== "published" ? (
                        <ActionForm
                          action={setPublishState}
                          hidden={{ resource: def.slug, id, action: "publish" }}
                        >
                          <IconAction icon="eye" label="Publish" />
                        </ActionForm>
                      ) : null}
                      {state === "published" ? (
                        <ActionForm
                          action={setPublishState}
                          hidden={{
                            resource: def.slug,
                            id,
                            action: "unpublish",
                          }}
                        >
                          <IconAction icon="eyeOff" label="Unpublish" />
                        </ActionForm>
                      ) : null}
                      {state !== "archived" ? (
                        <ActionForm
                          action={setPublishState}
                          hidden={{ resource: def.slug, id, action: "archive" }}
                        >
                          <IconAction icon="archive" label="Archive" danger />
                        </ActionForm>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </Cell>
            </Row>
          );
        })}
      </DataTable>
    </>
  );
}

/**
 * One value in a cell.
 *
 * Null is an em dash and not "0" or "—" chosen at the call site, because for
 * a homestay a null `fromPrice` means "ask us" and printing a zero there
 * would publish a price nobody quoted. Booleans become words; a bare "true"
 * in a table is not English.
 */
function renderValue(value: unknown, field: ResourceField): React.ReactNode {
  if (value === null || value === undefined || value === "") {
    return <span className="text-ink-softer">—</span>;
  }
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (field.money && typeof value === "number") return formatINR(value);
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  return String(value);
}

/**
 * Pre-render nothing, but constrain the segment to the known resources.
 *
 * `dynamicParams` stays at its default so these are still rendered on demand;
 * what this buys is that the route is declared over a closed set, which is
 * the same guarantee `findResource` enforces at runtime, stated once more
 * where Next can see it.
 */
export async function generateStaticParams() {
  return RESOURCES.map((r) => ({ resource: r.slug }));
}
