import Link from "next/link";
import { STAFF } from "@/lib/admin/access";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export default async function OverviewPage() {
  const user = await requireRole(STAFF, "/admin");
  const db = getDb();
  const [newLeads, leads, assessments, users, paidOrders] = await Promise.all([
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.count(),
    db.assessmentResponse.count(),
    db.user.count(),
    db.order.count({ where: { status: "PAID" } }),
  ]);
  const stats = [
    { label: "New leads to contact", value: newLeads, href: "/admin/leads?status=NEW" as const },
    { label: "All leads", value: leads, href: "/admin/leads" as const },
    { label: "Assessments taken", value: assessments, href: "/admin/assessments" as const },
    ...(user.role === "ADMIN"
      ? [
          { label: "Accounts", value: users, href: "/admin/users" as const },
          { label: "Paid orders", value: paidOrders, href: "/admin/orders?status=PAID" as const },
        ]
      : []),
  ];
  return (
    <>
      <h1 className="admin-title">Welcome, {user.name}</h1>
      <p className="admin-lead">
        Change what the website says under{" "}
        <Link className="admin-link" href="/admin/content">
          Website content
        </Link>
        .
      </p>
      <div className="admin-grid">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="admin-panel admin-stat">
            <strong>{stat.value}</strong>
            {stat.label}
          </Link>
        ))}
      </div>
    </>
  );
}
