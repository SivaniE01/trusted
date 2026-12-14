import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SECTIONS, type Item, type SectionKey } from "@/lib/content/editable";
import { getDb } from "@/lib/server/db";

export const contentTag = (key: SectionKey) => `content:${key}`;

/** Saved text for a section, or the defaults in code if nothing is saved or it can't be read. */
export async function readSection(key: SectionKey): Promise<{ items: Item[]; failed: boolean }> {
  const { schema, defaults } = SECTIONS[key];
  try {
    const row = await getDb().siteContent.findUnique({ where: { key } });
    const saved = row && schema.safeParse(row.value);
    return { items: saved?.success ? saved.data : defaults, failed: false };
  } catch (error) {
    console.error(`[content] could not read "${key}", showing defaults`, error);
    return { items: defaults, failed: true };
  }
}

/** For the public site: cached until the admin portal saves this section. */
export async function getSection(key: SectionKey): Promise<Item[]> {
  "use cache";
  cacheTag(contentTag(key));
  const { items, failed } = await readSection(key);
  /* don't hold on to fallback text for long after a database problem */
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  return items;
}
