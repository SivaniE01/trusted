import type { Metadata } from "next";
import { ADMINS } from "@/lib/admin/access";
import { formatDate, titleCase } from "@/lib/admin/format";
import { ORDER_STATUSES, orderFilters, orderQuery } from "@/lib/admin/orders";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";
import { formatPence } from "@/lib/shop/money";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireRole(ADMINS, "/admin/orders");
  const filters = orderFilters(await searchParams);
  const orders = await getDb().order.findMany({ ...orderQuery(filters), take: 100 });
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);

  return (
    <>
      <h1 className="admin-title">Orders</h1>
      <p className="admin-lead">The latest 100 matching. Refunds are made in the Stripe Dashboard and appear here.</p>
      <form key={params.toString()} className="admin-filters" action="/admin/orders">
        <input name="q" defaultValue={filters.q} placeholder="Buyer name or email" aria-label="Search" />
        <select name="status" defaultValue={filters.status ?? ""} aria-label="Status">
          <option value="">Any status</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {titleCase(status)}
            </option>
          ))}
        </select>
        <button type="submit" className="admin-button admin-button-primary">
          Apply filters
        </button>
        <a className="admin-button" href={`/admin/orders/export?${params}`}>
          Export CSV
        </a>
      </form>
      <div className="admin-panel admin-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Buyer</th>
              <th>Courses</th>
              <th>Total</th>
              <th>Status</th>
              <th>Receipt</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{formatDate(order.createdAt)}</td>
                <td>
                  {order.user.name}
                  <span className="block text-muted">{order.user.email}</span>
                </td>
                <td>{order.items.map((item) => item.name).join(", ")}</td>
                <td>{formatPence(order.totalPence)}</td>
                <td>
                  {titleCase(order.status)}
                  {order.refundedPence > 0 && (
                    <span className="block text-muted">{formatPence(order.refundedPence)} refunded</span>
                  )}
                </td>
                <td>
                  {order.receiptUrl && (
                    <a className="admin-link" href={order.receiptUrl} target="_blank" rel="noreferrer">
                      View
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6}>No orders yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
