import { describe, expect, it } from "vitest";
import { portalPose } from "@/lib/content/portal";
import { formatPrice, programs } from "@/lib/content/programs";
import { quizQuestions, scoreAssessment } from "@/lib/content/quiz";
import { TRACKS } from "@/lib/content/tracks";

describe("scoreAssessment (answers: weekly-use, most-advanced, unverified-answer, code, next-year, accountable-for, blocker)", () => {
  it.each([
    [[0, 0, 0, 0, 0, 0, 0], "AI Practitioner"],
    [[2, 2, 2, 2, 0, 0, 0], "AI Practitioner"], // technical but wants to work faster
    [[1, 1, 1, 0, 1, 0, 1], "Python for AI"], // wants to build, doesn't code
    [[1, 0, 1, 1, 1, 0, 0], "Python for AI"], // scripts a little, low level
    [[1, 1, 1, 1, 1, 1, 1], "Certified AI Engineer"],
    [[2, 2, 2, 2, 2, 1, 1], "Certified AI Engineer"],
    [[1, 1, 0, 0, 2, 2, 0], "AI Leadership"],
    [[2, 2, 2, 2, 2, 2, 2], "AI Leadership"],
  ])("%j → %s", (answers, track) => {
    expect(scoreAssessment(answers).track).toBe(track);
  });

  it("always recommends a selectable track with a blurb, and every course is reachable", () => {
    const reached = new Set<string>();
    const total = 3 ** quizQuestions.length;
    for (let n = 0; n < total; n++) {
      const answers = quizQuestions.map((_, i) => Math.floor(n / 3 ** i) % 3);
      const result = scoreAssessment(answers);
      expect(TRACKS).toContain(result.track);
      expect(result.blurb.length).toBeGreaterThan(10);
      reached.add(result.track);
    }
    expect([...reached].sort()).toEqual(
      ["AI Leadership", "AI Practitioner", "Certified AI Engineer", "Python for AI"].sort(),
    );
  });

  it("has seven questions with three answers each and unique ids", () => {
    expect(quizQuestions).toHaveLength(7);
    quizQuestions.forEach((q) => expect(q.answers).toHaveLength(3));
    expect(new Set(quizQuestions.map((q) => q.id)).size).toBe(quizQuestions.length);
  });
});

describe("programs", () => {
  it("formats whole-pound prices like the POC", () => {
    expect(formatPrice(399)).toBe("£399");
    expect(formatPrice(1095)).toBe("£1,095");
    expect(formatPrice(null)).toBe("On request");
  });

  it("stores prices as whole GBP integers", () => {
    programs.forEach((p) => {
      if (p.priceGbp !== null) expect(Number.isInteger(p.priceGbp)).toBe(true);
    });
  });

  it("has exactly one featured programme", () => {
    expect(programs.filter((p) => p.featured)).toHaveLength(1);
  });
});

describe("portalPose", () => {
  it("matches the POC carousel classes for 4 cards", () => {
    expect([0, 1, 2, 3].map((i) => portalPose(i, 0, 4))).toEqual(["active", "next", "far-next", "prev"]);
    expect([0, 1, 2, 3].map((i) => portalPose(i, 3, 4))).toEqual(["next", "far-next", "prev", "active"]);
  });
});
