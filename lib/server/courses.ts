import "server-only";
import { toPrograms, type ShownProgram } from "@/lib/content/editable";
import { getDb } from "@/lib/server/db";
import { getSection, readSection } from "@/lib/server/content";

export type CartLine = { slug: string; name: string; pricePence: number };
export type Cart = { lines: CartLine[]; totalPence: number; unavailable: string[] };

const onSale = (course: ShownProgram) => course.visible && course.priceGbp !== null;

/** For public pages: cached until the admin portal saves the courses. */
export async function publicCourses(): Promise<ShownProgram[]> {
  return toPrograms(await getSection("programs")).filter((course) => course.visible);
}

/**
 * For anything that charges money: read fresh, and fail rather than fall back to the prices in code,
 * which may be out of date.
 */
export async function liveCourses(): Promise<ShownProgram[]> {
  const { items, failed } = await readSection("programs");
  if (failed) throw new Error("Course prices can't be read right now.");
  return toPrograms(items);
}

export async function ownedSlugs(userId: string): Promise<Set<string>> {
  const items = await getDb().orderItem.findMany({
    where: { order: { userId, status: "PAID" } },
    select: { courseSlug: true },
  });
  return new Set(items.map((item) => item.courseSlug));
}

/** Why a course can't be bought, or null if it can. */
export async function unavailableReason(userId: string, slug: string): Promise<string | null> {
  const course = (await liveCourses()).find((c) => c.slug === slug);
  if (!course || !onSale(course)) return "This course can’t be bought online.";
  if ((await ownedSlugs(userId)).has(slug)) return "You’re already enrolled on this course.";
  return null;
}

/** The user's cart priced from the current content. Items that can no longer be bought are removed. */
export async function cartFor(userId: string): Promise<Cart> {
  const db = getDb();
  const [items, courses, owned] = await Promise.all([
    db.cartItem.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
    liveCourses(),
    ownedSlugs(userId),
  ]);

  const lines: CartLine[] = [];
  const gone: { slug: string; name: string }[] = [];
  for (const { courseSlug } of items) {
    const course = courses.find((c) => c.slug === courseSlug);
    if (course && onSale(course) && !owned.has(courseSlug)) {
      lines.push({ slug: courseSlug, name: course.name, pricePence: course.priceGbp! * 100 });
    } else {
      gone.push({ slug: courseSlug, name: course?.name ?? courseSlug });
    }
  }
  if (gone.length) {
    await db.cartItem.deleteMany({ where: { userId, courseSlug: { in: gone.map((g) => g.slug) } } });
  }

  return {
    lines,
    totalPence: lines.reduce((sum, line) => sum + line.pricePence, 0),
    unavailable: gone.map((g) => g.name),
  };
}
