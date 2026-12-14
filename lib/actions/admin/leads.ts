"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { STAFF } from "@/lib/admin/access";
import { LEAD_STATUSES } from "@/lib/admin/leads";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

const update = z.object({
  id: z.string().min(1).max(40),
  status: z.enum(LEAD_STATUSES),
  notes: z.string().trim().max(2000),
});

export async function updateLead(form: FormData) {
  await requireRole(STAFF, "/admin/leads");
  const parsed = update.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/admin/leads");
  const { id, status, notes } = parsed.data;
  await getDb().lead.updateMany({ where: { id }, data: { status, notes: notes || null } });
  redirect(`/admin/leads/${id}?saved=1`);
}
