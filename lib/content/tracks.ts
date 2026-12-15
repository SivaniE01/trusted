/** Single source of truth for the selectable tracks (Apply form + assessment results). */
export const TRACKS = [
  "Python for AI",
  "AI Practitioner",
  "Certified AI Engineer",
  "AI Leadership",
  "Team training",
] as const;
export type Track = (typeof TRACKS)[number];
export const DEFAULT_TRACK: Track = "Certified AI Engineer";

export function isTrack(value: unknown): value is Track {
  return typeof value === "string" && (TRACKS as readonly string[]).includes(value);
}

/** Topics on the contact form: every track, plus a catch-all. Stored in Lead.track. */
export const CONTACT_INTERESTS = [...TRACKS, "General enquiry"] as const;
export type ContactInterest = (typeof CONTACT_INTERESTS)[number];

export function isContactInterest(value: unknown): value is ContactInterest {
  return typeof value === "string" && (CONTACT_INTERESTS as readonly string[]).includes(value);
}
