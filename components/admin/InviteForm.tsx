"use client";

import { useActionState } from "react";
import { inviteMember } from "@/lib/actions/admin/users";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, null);
  return (
    <form action={action} className="admin-panel">
      <div className="admin-filters items-end">
        <label>
          Name
          <input name="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Role
          <select name="role" defaultValue="EDITOR">
            <option value="EDITOR">Editor: leads and website content</option>
            <option value="ADMIN">Admin: everything</option>
          </select>
        </label>
        <button type="submit" className="admin-button admin-button-primary" disabled={pending}>
          {pending ? "Sending…" : "Send invitation"}
        </button>
      </div>
      {state && (
        <p role={state.ok ? "status" : "alert"} className="m-0 text-sm text-gold-bright">
          {state.message}
        </p>
      )}
    </form>
  );
}
