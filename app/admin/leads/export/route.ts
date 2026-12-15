import type { NextRequest } from "next/server";
import { STAFF } from "@/lib/admin/access";
import { toCsv } from "@/lib/admin/csv";
import { leadFilters, leadQuery } from "@/lib/admin/leads";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export async function GET(request: NextRequest) {
  await requireRole(STAFF, "/admin/leads");
  const filters = leadFilters(Object.fromEntries(request.nextUrl.searchParams));
  const leads = await getDb().lead.findMany(leadQuery(filters));
  const csv = toCsv(
    ["Name", "Email", "Topic", "Status", "Source", "Message", "Notes", "Received"],
    leads.map((l) => [l.name, l.email, l.track, l.status, l.source, l.message, l.notes, l.createdAt.toISOString()]),
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="leads.csv"',
      "cache-control": "no-store",
    },
  });
}
