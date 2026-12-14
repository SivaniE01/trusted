"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMINS } from "@/lib/admin/access";
import { ROLES } from "@/lib/auth/roles";
import { getAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export type InviteState = { ok: boolean; message: string } | null;

const invite = z.object({
  name: z.string().trim().min(2, "Enter their name").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email").max(200)),
  role: z.enum(["ADMIN", "EDITOR"]),
});

/** Creates a team account and emails a link for them to choose their own password. */
export async function inviteMember(_previous: InviteState, form: FormData): Promise<InviteState> {
  await requireRole(ADMINS, "/admin/users");
  const parsed = invite.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };
  const { name, email, role } = parsed.data;

  const db = getDb();
  if (await db.user.findUnique({ where: { email } })) {
    return { ok: false, message: "That email already has an account. Change its role in the list below." };
  }
  await db.user.create({ data: { id: randomUUID(), name, email, role, emailVerified: true } });
  await getAuth().api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
  revalidatePath("/admin/users");
  return { ok: true, message: `Invitation sent to ${email}. The link expires in one hour.` };
}

const userId = z.string().min(1).max(64);

export async function setRole(form: FormData) {
  const admin = await requireRole(ADMINS, "/admin/users");
  const parsed = z.object({ id: userId, role: z.enum(ROLES) }).safeParse(Object.fromEntries(form));
  /* never your own account: that's how the last admin locks themselves out */
  if (!parsed.success || parsed.data.id === admin.id) return;
  await getDb().user.updateMany({ where: { id: parsed.data.id }, data: { role: parsed.data.role } });
  revalidatePath("/admin/users");
}

export async function setDisabled(form: FormData) {
  const admin = await requireRole(ADMINS, "/admin/users");
  const parsed = z.object({ id: userId, disabled: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success || parsed.data.id === admin.id) return;
  const { id } = parsed.data;
  const disabled = parsed.data.disabled === "true";
  const db = getDb();
  await db.user.updateMany({ where: { id }, data: { disabled } });
  if (disabled) await db.session.deleteMany({ where: { userId: id } });
  revalidatePath("/admin/users");
}
