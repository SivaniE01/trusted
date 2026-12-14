import type { Role } from "@/lib/auth/roles";

/** Who can open what. Editors run leads and website text; only admins manage accounts. */
export const STAFF: readonly Role[] = ["ADMIN", "EDITOR"];
export const ADMINS: readonly Role[] = ["ADMIN"];

export const isStaff = (role: Role) => STAFF.includes(role);
