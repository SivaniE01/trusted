export type PortalPillar = {
  tag: string;
  title: string;
  body: string;
  features: [string, string, string];
  cta: string;
  /** Where the card button goes: a landing-page section or a course page. */
  href: string;
};

export const portalPillars: PortalPillar[] = [
  {
    tag: "PILLAR 01",
    title: "LEARN WITH SIGNAL",
    body: "No filler. Every session is hands-on, taught by practitioners and cut to what survives contact with work.",
    features: [
      "Live labs led by working practitioners",
      "Expert feedback on everything you submit",
      "Only the concepts you'll use on the job",
    ],
    cta: "Explore the programmes",
    href: "/#programs",
  },
  {
    tag: "PILLAR 02",
    title: "BUILD UNDER PRESSURE",
    body: "Real briefs. Production constraints. Every module ends in something built, tested or shipped.",
    features: [
      "Real-world briefs, not toy examples",
      "Cost, latency and reliability targets to hit",
      "Human judgement designed into every system",
    ],
    cta: "See what you'll build",
    href: "/#outcomes",
  },
  {
    tag: "PILLAR 03",
    title: "PROVE YOUR CAPABILITY",
    body: "Proof beats prompts. Your work is assessed to the standard employers use, then verified.",
    features: [
      "Independent assessment of your portfolio",
      "A verified credential that travels with you",
      "Reviewed against real employer standards",
    ],
    cta: "See how we assess",
    href: "/#method",
  },
  {
    tag: "PILLAR 04",
    title: "GET HIRED ON EVIDENCE",
    body: "Certification is the start. Your portfolio opens doors across our employer network.",
    features: ["Introductions to relevant roles", "1:1 career matching", "Interview preparation on your own work"],
    cta: "Join the talent network",
    href: "/courses/certified-ai-engineer",
  },
];

export type PortalPose = "active" | "next" | "prev" | "far-next";

/** POC carousel pose for card i when card `current` is active. */
export function portalPose(i: number, current: number, total: number): PortalPose {
  const diff = (i - current + total) % total;
  if (diff === 0) return "active";
  if (diff === 1) return "next";
  if (diff === total - 1) return "prev";
  return "far-next";
}
