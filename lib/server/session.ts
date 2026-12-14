import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { safeNext } from "@/lib/auth/redirect";
import { isRole, type Role } from "@/lib/auth/roles";
import { getAuth } from "@/lib/server/auth";

export type CurrentUser = { id: string; name: string; email: string; role: Role };

/**
 * The signed-in user, or null. Reads the database each time (role and disabled are never stale),
 * de-duplicated within one request. Call only inside <Suspense> or a Server Action.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, emailVerified, role, disabled } = session.user;
  if (disabled || !emailVerified) return null;
  return { id, name, email, role: isRole(role) ? role : "STUDENT" };
});

/** Every protected page and Server Action starts here. `next` brings the visitor back after sign-in. */
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(safeNext(next))}`);
  return user;
}

/** Signed in AND holding one of the roles. Others get a 404, which doesn't confirm the page exists. */
export async function requireRole(roles: readonly Role[], next: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (!roles.includes(user.role)) notFound();
  return user;
}
