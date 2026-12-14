import type { NextRequest } from "next/server";
import { ADMINS } from "@/lib/admin/access";
import { toCsv } from "@/lib/admin/csv";
import { orderFilters, orderQuery } from "@/lib/admin/orders";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export async function GET(request: NextRequest) {
  await requireRole(ADMINS, "/admin/orders");
  const filters = orderFilters(Object.fromEntries(request.nextUrl.searchParams));
  const orders = await getDb().order.findMany(orderQuery(filters));
  const pounds = (pence: number) => (pence / 100).toFixed(2);
  const csv = toCsv(
    ["Date", "Name", "Email", "Courses", "Total GBP", "Refunded GBP", "Status", "Stripe payment"],
    orders.map((o) => [
      o.createdAt.toISOString(),
      o.user.name,
      o.user.email,
      o.items.map((i) => i.name).join("; "),
      pounds(o.totalPence),
      pounds(o.refundedPence),
      o.status,
      o.stripePaymentIntentId,
    ]),
  );
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="orders.csv"',
      "cache-control": "no-store",
    },
  });
}
