import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.hoisted(() => vi.fn());

vi.mock("@/lib/server/auth", () => ({ getAuth: () => ({ api: { getSession } }) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));

const { requireRole, requireUser } = await import("@/lib/server/session");

const signedIn = (extra = {}) =>
  getSession.mockResolvedValue({
    user: { id: "1", name: "A", email: "a@example.com", emailVerified: true, role: "STUDENT", ...extra },
  });

beforeEach(() => getSession.mockReset());

describe("page guards", () => {
  it("sends signed-out, disabled and unverified visitors to sign-in", async () => {
    getSession.mockResolvedValue(null);
    await expect(requireUser("/account")).rejects.toThrow("redirect:/sign-in?next=%2Faccount");
    signedIn({ disabled: true });
    await expect(requireUser("/account")).rejects.toThrow("redirect:");
    signedIn({ emailVerified: false });
    await expect(requireUser("/account")).rejects.toThrow("redirect:");
  });

  it("hides role-restricted pages from other roles", async () => {
    signedIn();
    await expect(requireRole(["ADMIN"], "/admin")).rejects.toThrow("notFound");
    signedIn({ role: "EDITOR" });
    await expect(requireRole(["ADMIN"], "/admin")).rejects.toThrow("notFound");
    await expect(requireRole(["ADMIN", "EDITOR"], "/admin")).resolves.toMatchObject({ role: "EDITOR" });
  });

  it("treats an unknown role as a student", async () => {
    signedIn({ role: "OWNER" });
    await expect(requireUser("/account")).resolves.toMatchObject({ role: "STUDENT" });
  });
});
