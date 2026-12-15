import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerList } from "@/components/admin/AnswerList";
import { updateLead } from "@/lib/actions/admin/leads";
import { STAFF } from "@/lib/admin/access";
import { formatDate, titleCase } from "@/lib/admin/format";
import { LEAD_STATUSES } from "@/lib/admin/leads";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({ params, searchParams }: PageProps<"/admin/leads/[id]">) {
  await requireRole(STAFF, "/admin/leads");
  const { id } = await params;
  const lead = await getDb().lead.findUnique({
    where: { id },
    include: { assessments: { orderBy: { createdAt: "desc" } } },
  });
  if (!lead) notFound();
  const saved = (await searchParams).saved === "1";

  return (
    <>
      <p className="mt-8 mb-0 text-sm">
        <Link className="admin-link" href="/admin/leads">
          ← All leads
        </Link>
      </p>
      <h1 className="admin-title">{lead.name}</h1>
      <p className="admin-lead">
        <a className="admin-link" href={`mailto:${lead.email}`}>
          {lead.email}
        </a>{" "}
        · {lead.track} · received {formatDate(lead.createdAt)}
        {lead.source && ` · from ${lead.source}`}
      </p>

      {lead.message && (
        <section className="admin-panel max-w-[560px]">
          <p className="admin-lead">Their message</p>
          <p className="m-0 text-[15px] leading-[1.7] whitespace-pre-wrap">{lead.message}</p>
        </section>
      )}

      <form key={lead.updatedAt.getTime()} action={updateLead} className="admin-panel grid max-w-[560px] gap-4">
        <input type="hidden" name="id" value={lead.id} />
        <label>
          Status
          <select name="status" defaultValue={lead.status}>
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {titleCase(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Notes
          <textarea name="notes" maxLength={2000} defaultValue={lead.notes ?? ""} />
        </label>
        <div className="admin-actions">
          <button className="admin-button admin-button-primary" type="submit">
            Save
          </button>
          {saved && <span role="status">Saved.</span>}
        </div>
      </form>

      {lead.assessments.map((assessment) => (
        <section key={assessment.id} className="admin-panel">
          <p className="admin-lead">
            Assessment on {formatDate(assessment.createdAt)}: recommended {assessment.result}
          </p>
          <AnswerList answers={assessment.answers} />
        </section>
      ))}
    </>
  );
}
