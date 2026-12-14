"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/server/db";
import { unavailableReason } from "@/lib/server/courses";
import { getCurrentUser, requireUser } from "@/lib/server/session";

export type AddResult = { ok: true } | { ok: false; signIn: true } | { ok: false; signIn: false; message: string };

const isSlug = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9-]{1,60}$/.test(value);

/** Signed-out visitors get `signIn` back, so the page can send them to log in and return here. */
export async function addToCart(slug: string): Promise<AddResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, signIn: true };
  if (!isSlug(slug)) return { ok: false, signIn: false, message: "Unknown course." };

  const reason = await unavailableReason(user.id, slug);
  if (reason) return { ok: false, signIn: false, message: reason };

  await getDb().cartItem.upsert({
    where: { userId_courseSlug: { userId: user.id, courseSlug: slug } },
    create: { userId: user.id, courseSlug: slug },
    update: {},
  });
  return { ok: true };
}

export async function removeFromCart(form: FormData) {
  const user = await requireUser("/cart");
  const slug = form.get("slug");
  if (!isSlug(slug)) return;
  await getDb().cartItem.deleteMany({ where: { userId: user.id, courseSlug: slug } });
  revalidatePath("/cart");
}

/** What the header shows. Asked from the browser so the public pages can stay static. */
export async function headerState(): Promise<{ signedIn: boolean; cartCount: number }> {
  const user = await getCurrentUser();
  if (!user) return { signedIn: false, cartCount: 0 };
  return { signedIn: true, cartCount: await getDb().cartItem.count({ where: { userId: user.id } }) };
}
