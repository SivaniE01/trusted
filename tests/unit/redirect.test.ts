import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it("keeps paths on this site, with their query", () => {
    expect(safeNext("/enrol/python-for-ai")).toBe("/enrol/python-for-ai");
    expect(safeNext("/admin/leads?status=NEW")).toBe("/admin/leads?status=NEW");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/..//evil.example",
    "javascript:alert(1)",
    "account",
    "",
    undefined,
    ["/account"],
  ])("falls back for %j", (value) => {
    expect(safeNext(value)).toBe("/account");
  });
});
