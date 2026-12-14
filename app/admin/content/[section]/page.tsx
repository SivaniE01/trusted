import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionEditor } from "@/components/admin/SectionEditor";
import { STAFF } from "@/lib/admin/access";
import { isSectionKey, SECTIONS, type Section } from "@/lib/content/editable";
import { readSection } from "@/lib/server/content";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Edit content" };

export default async function SectionPage({ params }: PageProps<"/admin/content/[section]">) {
  await requireRole(STAFF, "/admin/content");
  const { section: key } = await params;
  if (!isSectionKey(key)) notFound();
  const section: Section = SECTIONS[key];
  /* uncached: the editor must start from what is saved right now */
  const { items, failed } = await readSection(key);

  return (
    <>
      <p className="mt-8 mb-0 text-sm">
        <Link className="admin-link" href="/admin/content">
          ← All sections
        </Link>
      </p>
      <h1 className="admin-title">{section.title}</h1>
      <p className="admin-lead">{section.description}</p>
      {failed ? (
        <p role="alert">The saved text couldn’t be read, so editing is off. Check the database and reload.</p>
      ) : (
        <SectionEditor
          key={key}
          sectionKey={key}
          fields={section.fields}
          itemTitle={section.itemTitle}
          list={section.list}
          initialItems={items}
        />
      )}
    </>
  );
}
