import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { findResource } from "@/lib/admin-resources";
import { getFields } from "@/lib/admin-fields";
import { PageHeading, LoadError } from "@/components/admin/Shell";
import { RecordForm } from "@/components/admin/RecordForm";
import { DeleteRecord } from "@/components/admin/DeleteRecord";
import { TicketTiers } from "@/components/admin/TicketTiers";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}): Promise<Metadata> {
  const { resource } = await params;
  const def = findResource(resource);
  return {
    title: def ? `Edit ${def.singular}` : "Edit",
    robots: { index: false, follow: false, nocache: true },
  };
}

/**
 * One record, editable.
 *
 * The form is built from `update` rather than `create`, which is not the same
 * list: the planner and copy tables omit the key a row is addressed by,
 * because a PATCH that renamed the key would move the row rather than edit
 * it. Reading the two separately is what keeps that correct without this page
 * knowing which tables they are.
 */
export default async function EditRecordPage({
  params,
}: {
  params: Promise<{ resource: string; id: string }>;
}) {
  const { resource, id } = await params;
  const def = findResource(resource);
  if (!def) notFound();

  const back = { href: `/admin/content/${def.slug}`, label: def.title };

  /* The record and its shape, together — neither is useful alone. */
  const [record, described] = await Promise.all([
    apiFetch<Record<string, unknown>>(`/${def.slug}/${id}`),
    getFields(def.slug),
  ]);

  if (!record.ok) {
    /* A missing record is a 404, not a loading error. */
    if (record.error.code === "not_found") notFound();
    return (
      <>
        <PageHeading title={`Edit ${def.singular}`} back={back} />
        <LoadError what={def.singular} message={record.error.message} />
      </>
    );
  }
  if (!described.ok) {
    return (
      <>
        <PageHeading title={`Edit ${def.singular}`} back={back} />
        <LoadError what="this form" message={described.error.message} />
      </>
    );
  }

  const row = record.data;
  const name = String(row[def.titleField] ?? id);

  return (
    <>
      <PageHeading
        title={name}
        intro={`Editing this ${def.singular}.`}
        count={typeof row.status === "string" ? row.status : undefined}
        back={back}
      />
      <RecordForm
        resource={def.slug}
        fields={described.data.update}
        mode="edit"
        id={id}
        values={row}
        singular={def.singular}
        listPath={back.href}
        publicPath={
          def.publicPath && typeof row.slug === "string"
            ? def.publicPath(row.slug)
            : undefined
        }
      />

      {def.slug === "events" && typeof row.id === "string" ? (
        <TicketTiers eventId={row.id} />
      ) : null}

      {/*
       * Below the form, not in it: a delete is not one of the form's
       * buttons. `name` is what the operator must type back, and it is the
       * title the list showed them, so the two agree.
       */}
      <DeleteRecord
        resource={def.slug}
        id={id}
        name={name}
        singular={def.singular}
      />
    </>
  );
}
