import { CONTACT_INTERESTS, isContactInterest } from "@/lib/content/tracks";

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "ENROLLED", "CLOSED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const isLeadStatus = (value: unknown): value is LeadStatus =>
  typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);

/** Every value Lead.track can hold: the tracks, plus "General enquiry" from the contact form. */
export const LEAD_TRACKS = CONTACT_INTERESTS;

export type LeadFilters = { q: string; status?: LeadStatus; track?: string; oldestFirst: boolean; page: number };

/** Reads the list's URL parameters, ignoring anything unexpected. */
export function leadFilters(params: Record<string, string | string[] | undefined>): LeadFilters {
  const one = (name: string) => (typeof params[name] === "string" ? (params[name] as string) : "");
  const status = one("status");
  const track = one("track");
  return {
    q: one("q").trim().slice(0, 100),
    status: isLeadStatus(status) ? status : undefined,
    track: isContactInterest(track) ? track : undefined,
    oldestFirst: one("sort") === "oldest",
    page: Math.max(1, Math.trunc(Number(one("page"))) || 1),
  };
}

export function leadQuery({ q, status, track, oldestFirst }: LeadFilters) {
  return {
    where: {
      status,
      track,
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }),
    },
    orderBy: { createdAt: oldestFirst ? ("asc" as const) : ("desc" as const) },
  };
}
