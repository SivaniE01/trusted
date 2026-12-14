import type { Metadata } from "next";
import Link from "next/link";
import { AnswerList } from "@/components/admin/AnswerList";
import { STAFF } from "@/lib/admin/access";
import { formatDate } from "@/lib/admin/format";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Assessments" };

export default async function AssessmentsPage() {
  await requireRole(STAFF, "/admin/assessments");
  const responses = await getDb().assessmentResponse.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { lead: { select: { id: true, name: true } } },
  });
  return (
    <>
      <h1 className="admin-title">Assessments</h1>
      <p className="admin-lead">The latest 100 quiz responses.</p>
      <div className="admin-panel admin-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Taken</th>
              <th>Answers</th>
              <th>Recommended</th>
              <th>Lead</th>
            </tr>
          </thead>
          <tbody>
            {responses.map((response) => (
              <tr key={response.id}>
                <td>{formatDate(response.createdAt)}</td>
                <td>
                  <AnswerList answers={response.answers} />
                </td>
                <td>{response.result}</td>
                <td>
                  {response.lead ? (
                    <Link className="admin-link" href={`/admin/leads/${response.lead.id}`}>
                      {response.lead.name}
                    </Link>
                  ) : (
                    "Didn’t apply"
                  )}
                </td>
              </tr>
            ))}
            {responses.length === 0 && (
              <tr>
                <td colSpan={4}>No responses yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
