import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ assessmentCreate: vi.fn(), verifyTurnstile: vi.fn() }));

vi.mock("@/lib/server/db", () => ({ getDb: () => ({ assessmentResponse: { create: mocks.assessmentCreate } }) }));
vi.mock("@/lib/server/turnstile", () => ({ verifyTurnstile: mocks.verifyTurnstile }));
vi.mock("@/lib/server/requestInfo", () => ({ getClientIp: async () => "203.0.113.7" }));

import { submitAssessment } from "@/lib/actions/submitAssessment";
import { resetRateLimits } from "@/lib/server/rateLimit";

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimits();
  mocks.verifyTurnstile.mockResolvedValue(true);
  mocks.assessmentCreate.mockResolvedValue({ id: "resp_1" });
});

describe("submitAssessment", () => {
  it("scores on the server and stores answers with question ids", async () => {
    const result = await submitAssessment({ answers: [2, 2, 2, 2, 2, 2, 2], turnstileToken: "tok" });
    expect(result).toEqual({
      ok: true,
      data: { id: "resp_1", track: "AI Leadership", blurb: expect.any(String) },
    });
    expect(mocks.assessmentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          answers: [
            { questionId: "weekly-use", answerIndex: 2 },
            { questionId: "most-advanced", answerIndex: 2 },
            { questionId: "unverified-answer", answerIndex: 2 },
            { questionId: "code", answerIndex: 2 },
            { questionId: "next-year", answerIndex: 2 },
            { questionId: "accountable-for", answerIndex: 2 },
            { questionId: "blocker", answerIndex: 2 },
          ],
          result: "AI Leadership",
        },
      }),
    );
  });

  it("rejects tampered answers", async () => {
    const result = await submitAssessment({ answers: [9, 9, 9, 9, 9, 9, 9], turnstileToken: "tok" });
    expect(result.ok).toBe(false);
    expect(mocks.assessmentCreate).not.toHaveBeenCalled();
  });

  it("still returns the recommendation if saving fails", async () => {
    mocks.assessmentCreate.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await submitAssessment({ answers: [0, 0, 0, 0, 0, 0, 0], turnstileToken: "tok" });
    expect(result).toEqual({ ok: true, data: { id: null, track: "AI Practitioner", blurb: expect.any(String) } });
  });
});
