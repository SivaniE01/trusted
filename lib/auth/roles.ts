/** Mirrors the Role enum in prisma/schema.prisma. STUDENT is what public sign-up creates. */
export const ROLES = ["STUDENT", "EDITOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}
