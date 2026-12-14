import { describe, expect, it } from "vitest";
import { assessmentSchema } from "@/lib/validation/assessment";

describe("assessmentSchema", () => {
  it("accepts three answers between 0 and 2", () => {
    expect(assessmentSchema.safeParse({ answers: [0, 1, 2], turnstileToken: "t" }).success).toBe(true);
  });

  it.each([
    ["too few answers", [0, 1]],
    ["too many answers", [0, 1, 2, 0]],
    ["out-of-range index", [0, 1, 3]],
    ["negative index", [-1, 1, 2]],
    ["non-integer index", [0, 1.5, 2]],
  ])("rejects %s", (_label, answers) => {
    expect(assessmentSchema.safeParse({ answers, turnstileToken: "t" }).success).toBe(false);
  });
});
