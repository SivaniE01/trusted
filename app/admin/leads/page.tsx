import type { Metadata } from "next";
import Link from "next/link";
import { STAFF } from "@/lib/admin/access";
import { formatDate, titleCase } from "@/lib/admin/format";
import { LEAD_STATUSES, leadFilters, leadQuery, LEAD_TRACKS } from "@/lib/admin/leads";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Leads" };

const PAGE_SIZE = 25;

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  await requireRole(STAFF, "/admin/leads");
  const filters = leadFilters(await searchParams);
  const query = leadQuery(filters);
  const db = getDb();
  const [leads, total] = await Promise.all([
    db.lead.findMany({ ...query, skip: (filters.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.lead.count({ where: query.where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.track) params.set("track", filters.track);
  if (filters.oldestFirst) params.set("sort", "oldest");
  const pageHref = (page: number) =>
    `/admin/leads?${new URLSearchParams([...params, ["page", String(page)]])}` as const;

  return (
    <>
      <h1 className="admin-title">Leads</h1>
      <p className="admin-lead">{total} matching</p>
      {/* plain GET form: the filters live in the URL, so a view can be bookmarked */}
      <form key={params.toString()} className="admin-filters" action="/admin/leads">
        <input name="q" defaultValue={filters.q} placeholder="Name or email" aria-label="Search" />
        <select name="status" defaultValue={filters.status ?? ""} aria-label="Status">
          <option value="">Any status</option>
          {LEAD_STATUSES.map((status) => (
            <option key={status} value={status}>
              {titleCase(status)}
            </option>
          ))}
        </select>
        <select name="track" defaultValue={filters.track ?? ""} aria-label="Topic">
          <option value="">Any topic</option>
          {LEAD_TRACKS.map((track) => (
            <option key={track}>{track}</option>
          ))}
        </select>
        <select name="sort" defaultValue={filters.oldestFirst ? "oldest" : "newest"} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <button className="admin-button admin-button-primary" type="submit">
          Apply filters
        </button>
        {/* a download, not a page: <Link> would try to prefetch it */}
        <a className="admin-button" href={`/admin/leads/export?${params}`}>
          Export CSV
        </a>
      </form>

      <div className="admin-panel admin-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Topic</th>
              <th>Source</th>
              <th>Status</th>
              <th>Received</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <Link className="admin-link" href={`/admin/leads/${lead.id}`}>
                    {lead.name}
                  </Link>
                </td>
                <td>{lead.email}</td>
                <td>{lead.track}</td>
                <td>{lead.source ?? "—"}</td>
                <td>{titleCase(lead.status)}</td>
                <td>{formatDate(lead.createdAt)}</td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td colSpan={6}>No leads match.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="admin-actions" aria-label="Pages">
          {filters.page > 1 && (
            <Link className="admin-button" href={pageHref(filters.page - 1)}>
              Previous
            </Link>
          )}
          <span className="text-sm text-muted">
            Page {filters.page} of {pages}
          </span>
          {filters.page < pages && (
            <Link className="admin-button" href={pageHref(filters.page + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
