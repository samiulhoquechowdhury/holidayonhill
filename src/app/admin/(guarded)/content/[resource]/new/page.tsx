import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findResource } from "@/lib/admin-resources";
import { getFields } from "@/lib/admin-fields";
import { PageHeading, LoadError } from "@/components/admin/Shell";
import { RecordForm } from "@/components/admin/RecordForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ resource: string }>;
}): Promise<Metadata> {
  const { resource } = await params;
  const def = findResource(resource);
  return {
    title: def ? `New ${def.singular}` : "New",
    robots: { index: false, follow: false, nocache: true },
  };
}

/**
 * A new record.
 *
 * `new` is a static segment, so it is matched in preference to the sibling
 * `[id]` route and no record can shadow it — there is no way to end up
 * editing a tour whose slug happens to be "new".
 */
export default async function NewRecordPage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const { resource } = await params;
  const def = findResource(resource);
  if (!def) notFound();

  const back = { href: `/admin/content/${def.slug}`, label: def.title };
  const described = await getFields(def.slug);

  if (!described.ok) {
    return (
      <>
        <PageHeading title={`New ${def.singular}`} back={back} />
        <LoadError what="this form" message={described.error.message} />
      </>
    );
  }

  return (
    <>
      <PageHeading
        title={`New ${def.singular}`}
        intro={def.blurb}
        back={back}
      />
      <RecordForm
        resource={def.slug}
        fields={described.data.create}
        mode="create"
        singular={def.singular}
        listPath={back.href}
      />
    </>
  );
}
