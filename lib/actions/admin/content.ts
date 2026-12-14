"use server";

import { updateTag } from "next/cache";
import { STAFF } from "@/lib/admin/access";
import { isSectionKey, SECTIONS, type Item } from "@/lib/content/editable";
import { contentTag } from "@/lib/server/content";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export type SaveResult = { ok: true; items: Item[] } | { ok: false; message: string };

export async function saveContent(key: string, input: unknown): Promise<SaveResult> {
  await requireRole(STAFF, "/admin/content");
  if (!isSectionKey(key)) return { ok: false, message: "Unknown section." };
  const section = SECTIONS[key];
  const parsed = section.schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    const [index, name] = issue.path;
    const label = section.fields.find((f) => f.name === name)?.label;
    const where = typeof index === "number" && label ? `Item ${index + 1}, ${label}: ` : "";
    return { ok: false, message: `${where}${issue.message}` };
  }
  await getDb().siteContent.upsert({
    where: { key },
    create: { key, value: parsed.data },
    update: { value: parsed.data },
  });
  updateTag(contentTag(key));
  return { ok: true, items: parsed.data };
}

/** Removes the saved text, so the section shows the original wording again. */
export async function resetContent(key: string): Promise<SaveResult> {
  await requireRole(STAFF, "/admin/content");
  if (!isSectionKey(key)) return { ok: false, message: "Unknown section." };
  await getDb().siteContent.deleteMany({ where: { key } });
  updateTag(contentTag(key));
  return { ok: true, items: SECTIONS[key].defaults };
}
