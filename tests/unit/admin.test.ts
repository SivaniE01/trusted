import { beforeEach, describe, expect, it, vi } from "vitest";
import { toCsv } from "@/lib/admin/csv";
import { leadFilters } from "@/lib/admin/leads";
import { SECTIONS, toPrograms, toTestimonials } from "@/lib/content/editable";
import { faqs } from "@/lib/content/faqs";
import { programs } from "@/lib/content/programs";
import { testimonials } from "@/lib/content/testimonials";

const db = vi.hoisted(() => ({ siteContent: { upsert: vi.fn(), deleteMany: vi.fn() }, user: { updateMany: vi.fn() } }));
const role = vi.hoisted(() => ({ current: "STUDENT" }));

vi.mock("@/lib/server/db", () => ({ getDb: () => db }));
vi.mock("@/lib/server/auth", () => ({ getAuth: () => ({}) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/server/session", () => ({
  requireRole: async (roles: string[]) => {
    if (!roles.includes(role.current)) throw new Error("notFound");
    return { id: "me", role: role.current };
  },
}));

const { saveContent, resetContent } = await import("@/lib/actions/admin/content");
const { setRole, setDisabled } = await import("@/lib/actions/admin/users");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};

beforeEach(() => vi.clearAllMocks());

describe("editable content", () => {
  it("has defaults that pass its own rules", () => {
    for (const section of Object.values(SECTIONS)) {
      expect(section.schema.safeParse(section.defaults).error).toBeUndefined();
    }
  });

  it("turns the defaults back into what the page components expect", () => {
    expect(toPrograms(SECTIONS.programs.defaults)).toEqual(programs.map((p) => ({ ...p, visible: true, details: "" })));
    expect(toTestimonials(SECTIONS.testimonials.defaults)).toMatchObject(testimonials);
    expect(SECTIONS.faqs.defaults).toEqual(faqs);
  });

  it("refuses empty text and two highlighted courses", () => {
    expect(SECTIONS.faqs.schema.safeParse([{ question: " ", answer: "x" }]).success).toBe(false);
    const allFeatured = SECTIONS.programs.defaults.map((p) => ({ ...p, featured: true }));
    expect(SECTIONS.programs.schema.safeParse(allFeatured).success).toBe(false);
  });
});

describe("admin actions check the role themselves", () => {
  it("blocks students from website content", async () => {
    role.current = "STUDENT";
    await expect(saveContent("faqs", SECTIONS.faqs.defaults)).rejects.toThrow("notFound");
    await expect(resetContent("faqs")).rejects.toThrow("notFound");
    expect(db.siteContent.upsert).not.toHaveBeenCalled();
    expect(db.siteContent.deleteMany).not.toHaveBeenCalled();
  });

  it("lets editors save valid content only", async () => {
    role.current = "EDITOR";
    await expect(saveContent("faqs", [])).resolves.toMatchObject({ ok: false });
    await expect(saveContent("nope", [])).resolves.toMatchObject({ ok: false });
    expect(db.siteContent.upsert).not.toHaveBeenCalled();
    await expect(saveContent("faqs", SECTIONS.faqs.defaults)).resolves.toMatchObject({ ok: true });
    expect(db.siteContent.upsert).toHaveBeenCalledOnce();
  });

  it("keeps accounts admin-only, and admins can't demote or disable themselves", async () => {
    role.current = "EDITOR";
    await expect(setRole(form({ id: "other", role: "ADMIN" }))).rejects.toThrow("notFound");
    role.current = "ADMIN";
    await setRole(form({ id: "me", role: "STUDENT" }));
    await setDisabled(form({ id: "me", disabled: "true" }));
    expect(db.user.updateMany).not.toHaveBeenCalled();
  });
});

describe("lead list", () => {
  it("ignores unexpected filter values", () => {
    expect(leadFilters({ status: "HACK", track: "x", page: "-3", q: ["a"] })).toEqual({
      q: "",
      status: undefined,
      track: undefined,
      oldestFirst: false,
      page: 1,
    });
  });

  it("escapes CSV cells and disarms spreadsheet formulas", () => {
    expect(toCsv(["a"], [['say "hi"'], ["=1+1"], [null]])).toBe('"a"\r\n"say ""hi"""\r\n"\'=1+1"\r\n""');
  });
});
