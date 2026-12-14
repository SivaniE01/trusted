import type { Metadata } from "next";
import { InviteForm } from "@/components/admin/InviteForm";
import { setDisabled, setRole } from "@/lib/actions/admin/users";
import { ADMINS } from "@/lib/admin/access";
import { formatDate, titleCase } from "@/lib/admin/format";
import { ROLES } from "@/lib/auth/roles";
import { getDb } from "@/lib/server/db";
import { requireRole } from "@/lib/server/session";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireRole(ADMINS, "/admin/users");
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const users = await getDb().user.findMany({
    where: q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
      : undefined,
    /* team first, then newest */
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <>
      <h1 className="admin-title">Users</h1>
      <p className="admin-lead">Invite a team member, or manage existing accounts.</p>
      <InviteForm />
      <form className="admin-filters" action="/admin/users">
        <input name="q" defaultValue={q} placeholder="Name or email" aria-label="Search" />
        <button type="submit" className="admin-button">
          Search
        </button>
      </form>
      <div className="admin-panel admin-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Joined</th>
              <th>Role</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>
                  {user.email}
                  {!user.emailVerified && <span className="block text-xs text-muted">Email not confirmed</span>}
                </td>
                <td>{formatDate(user.createdAt)}</td>
                {user.id === me.id ? (
                  <td colSpan={2}>{titleCase(user.role)} (you)</td>
                ) : (
                  <>
                    <td>
                      <form action={setRole} className="admin-actions">
                        <input type="hidden" name="id" value={user.id} />
                        {/* keyed by role so the select shows the saved value after an update */}
                        <select
                          key={user.role}
                          name="role"
                          defaultValue={user.role}
                          aria-label={`Role of ${user.name}`}
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {titleCase(role)}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="admin-button">
                          Set
                        </button>
                      </form>
                    </td>
                    <td>
                      <form action={setDisabled}>
                        <input type="hidden" name="id" value={user.id} />
                        <input type="hidden" name="disabled" value={String(!user.disabled)} />
                        <button type="submit" className="admin-button">
                          {user.disabled ? "Enable" : "Disable"}
                        </button>
                      </form>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
