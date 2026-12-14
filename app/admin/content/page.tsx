import type { Metadata } from "next";
import Link from "next/link";
import { STAFF } from "@/lib/admin/access";
import { SECTIONS } from "@/lib/content/editable";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Website content" };

export default async function ContentPage() {
  await requireRole(STAFF, "/admin/content");
  return (
    <>
      <h1 className="admin-title">Website content</h1>
      <p className="admin-lead">Changes appear on the website as soon as you save.</p>
      <div className="admin-grid">
        {Object.entries(SECTIONS).map(([key, section]) => (
          <Link key={key} href={`/admin/content/${key}`} className="admin-panel">
            <strong className="mb-2 block">{section.title}</strong>
            <span className="text-sm text-muted">{section.description}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
