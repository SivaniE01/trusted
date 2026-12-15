import type { Track } from "@/lib/content/tracks";

export type QuizQuestion = { id: string; question: string; answers: [string, string, string] };

/**
 * The 2-minute AI level assessment. Every question has three answers, ordered from least to most
 * advanced (or, for the last three, by direction: 0 = apply AI, 1 = build with AI, 2 = lead AI).
 * Question ids are stored with each response, so never reuse an id for a different question.
 * In the ★ scope this moves to the database.
 */
export const quizQuestions: QuizQuestion[] = [
  {
    id: "weekly-use",
    question: "In a typical week, how much of your work involves AI tools?",
    answers: ["Rarely or never", "A few tasks: drafting, research, summaries", "It's built into how I work every day"],
  },
  {
    id: "most-advanced",
    question: "What's the most advanced thing you've done with AI?",
    answers: [
      "Asked a chatbot questions",
      "Built prompts or workflows others reuse",
      "Shipped something using an API, agent or automation",
    ],
  },
  {
    id: "unverified-answer",
    question: "An AI tool gives you a confident answer you can't verify. What do you do?",
    answers: [
      "Use it. It sounded sure of itself",
      "Check it against a trusted source first",
      "Build in checks (grounding, tests, evals) so errors get caught every time",
    ],
  },
  {
    id: "code",
    question: "How comfortable are you with code?",
    answers: ["I don't write code", "I can read and tweak scripts", "I write Python or similar regularly"],
  },
  {
    id: "next-year",
    question: "What would make the biggest difference to your career in the next year?",
    answers: [
      "Getting more done in my current role",
      "Building and shipping AI-powered products",
      "Leading AI adoption for my team or organisation",
    ],
  },
  {
    id: "accountable-for",
    question: "Which best describes what you're accountable for?",
    answers: [
      "My own tasks and deliverables",
      "A product, system or technical outcome",
      "A team, a budget or a business unit",
    ],
  },
  {
    id: "blocker",
    question: "What's holding you back with AI right now?",
    answers: [
      "Not knowing where to start or what's worth learning",
      "Turning prototypes into something reliable in production",
      "Getting buy-in, governance and measurable ROI",
    ],
  },
];

export type QuizResult = { track: Track; blurb: string };

const blurbs: Record<"Python for AI" | "AI Practitioner" | "Certified AI Engineer" | "AI Leadership", string> = {
  "Python for AI":
    "You want to build with AI, and Python is the skill that unlocks it. Start with the fundamentals and work up to real automations.",
  "AI Practitioner":
    "You'll get the most from sharper prompting, repeatable workflows and the judgement to use AI safely in the work you already do.",
  "Certified AI Engineer":
    "You have the base to build. Turn it into production-grade systems and a verified portfolio that employers can assess.",
  "AI Leadership":
    "Your impact comes from direction, not hands-on tooling. Pick the right use cases, set governance and lead adoption that shows measurable value.",
};

/**
 * Routing, from the answers in question order (each 0–2):
 *  - level  = weekly-use + most-advanced + unverified-answer (0–6)
 *  - code   = code (0–2)
 *  - the three direction questions (next-year, accountable-for, blocker) each vote
 *    2 = lead, 1 = build, 0 = apply.
 *
 *  1. Two or more "lead" votes → AI Leadership.
 *  2. Wants to build (picked "build" for next-year, or two or more "build" votes):
 *       no code, or a little code with a low level → Python for AI; otherwise → Certified AI Engineer.
 *  3. Everyone else → AI Practitioner.
 *
 * Runs on the server only (lib/actions/submitAssessment.ts).
 */
export function scoreAssessment(answerIndexes: readonly number[]): QuizResult {
  const at = (index: number) => answerIndexes[index] ?? 0;
  const level = at(0) + at(1) + at(2);
  const code = at(3);
  const direction = [at(4), at(5), at(6)];
  const leadVotes = direction.filter((vote) => vote === 2).length;
  const buildVotes = direction.filter((vote) => vote === 1).length;
  const wantsToBuild = at(4) === 1 || buildVotes >= 2;

  let track: keyof typeof blurbs;
  if (leadVotes >= 2) track = "AI Leadership";
  else if (!wantsToBuild) track = "AI Practitioner";
  else if (code === 0 || (code === 1 && level <= 2)) track = "Python for AI";
  else track = "Certified AI Engineer";

  return { track, blurb: blurbs[track] };
}
