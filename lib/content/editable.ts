import { z } from "zod";
import { faqs, type Faq } from "@/lib/content/faqs";
import { outcomes, type Outcome } from "@/lib/content/outcomes";
import { programs, type Program } from "@/lib/content/programs";
import { site } from "@/lib/content/site";
import { testimonials, type Testimonial } from "@/lib/content/testimonials";

/**
 * The parts of the website the admin portal can edit. Every section is a list of flat records, so one editor
 * handles all of them. Layout, images, headings and animation settings stay in code.
 */
export type Item = Record<string, string | number | boolean | null>;

export type Field = {
  name: string;
  label: string;
  type: "text" | "textarea" | "price" | "checkbox";
};

export type Section = {
  title: string;
  description: string;
  fields: Field[];
  /** Field that names each record in the editor; otherwise records are numbered. */
  itemTitle?: string;
  /** Records can be added, removed and reordered within these limits. Absent = fixed set. */
  list?: { min: number; max: number };
  schema: z.ZodType<Item[]>;
  defaults: Item[];
};

const text = (max: number) => z.string().trim().min(1, "This can’t be empty").max(max);
const exactly = <T extends z.ZodType>(item: T, count: number) => z.array(item).length(count);
const field = (name: string, label: string, type: Field["type"] = "text"): Field => ({ name, label, type });

export const SECTIONS = {
  hero: {
    title: "Hero",
    description: "The headline block at the top of the home page.",
    fields: [
      field("availability", "Availability badge"),
      field("kicker", "Line above the headline"),
      field("line1", "Headline, first line"),
      field("line2", "Headline, second line"),
      field("copy", "Introduction", "textarea"),
    ],
    schema: exactly(
      z.object({ availability: text(80), kicker: text(80), line1: text(40), line2: text(40), copy: text(240) }),
      1,
    ),
    defaults: [{ ...site.hero }],
  },
  programs: {
    title: "Courses",
    description: "Course cards and prices. Leave the price empty to show “On request”.",
    itemTitle: "name",
    fields: [
      field("name", "Name"),
      field("level", "Level label"),
      field("summary", "Summary", "textarea"),
      field("details", "Details for the course page (optional)", "textarea"),
      field("meta1", "Detail 1"),
      field("meta2", "Detail 2"),
      field("priceGbp", "Price in pounds (whole number)", "price"),
      field("badge", "Badge (optional)"),
      field("featured", "Highlight this card", "checkbox"),
      field("visible", "Show on the website", "checkbox"),
    ],
    schema: exactly(
      z.object({
        slug: z.enum(programs.map((p) => p.slug) as [string, ...string[]]),
        name: text(40),
        level: text(40),
        summary: text(220),
        details: z.string().trim().max(1500).default(""),
        meta1: text(40),
        meta2: text(40),
        priceGbp: z.number().int("Use whole pounds").min(1).max(100_000).nullable(),
        badge: z.string().trim().max(30),
        featured: z.boolean(),
        visible: z.boolean(),
      }),
      programs.length,
    )
      .refine((items) => items.filter((p) => p.featured).length <= 1, "Highlight one course at most")
      .refine((items) => items.some((p) => p.visible), "Show at least one course")
      .refine((items) => new Set(items.map((p) => p.slug)).size === items.length, "Each course must appear once"),
    defaults: programs.map((p) => ({
      slug: p.slug,
      name: p.name,
      level: p.level,
      summary: p.summary,
      details: "",
      meta1: p.meta[0],
      meta2: p.meta[1],
      priceGbp: p.priceGbp,
      badge: p.badge ?? "",
      featured: p.featured,
      visible: true,
    })),
  },
  outcomes: {
    title: "Outcomes",
    description: "The four project results under “What graduates build”.",
    itemTitle: "title",
    fields: [field("metric", "Headline figure"), field("title", "Title"), field("body", "Description", "textarea")],
    schema: exactly(z.object({ metric: text(10), title: text(50), body: text(140) }), outcomes.length),
    defaults: outcomes.map((o) => ({ ...o })),
  },
  testimonials: {
    title: "Graduate stories",
    description: "The three testimonial cards. The middle one is highlighted.",
    itemTitle: "name",
    fields: [
      field("name", "Name"),
      field("initials", "Initials"),
      field("journey", "Career move"),
      field("badge", "Badge"),
      field("quote", "Quote", "textarea"),
    ],
    schema: exactly(
      z.object({ name: text(40), initials: text(3), journey: text(60), badge: text(30), quote: text(180) }),
      testimonials.length,
    ),
    defaults: testimonials.map((t) => ({
      name: t.name,
      initials: t.initials,
      journey: t.journey,
      badge: t.badge,
      quote: t.quote,
    })),
  },
  faqs: {
    title: "FAQs",
    description: "Questions and answers. Up to 8.",
    itemTitle: "question",
    fields: [field("question", "Question"), field("answer", "Answer", "textarea")],
    list: { min: 1, max: 8 },
    schema: z
      .array(z.object({ question: text(120), answer: text(400) }))
      .min(1)
      .max(8)
      .refine((items) => new Set(items.map((f) => f.question)).size === items.length, "Two questions are identical"),
    defaults: faqs.map((f) => ({ ...f })),
  },
  metrics: {
    title: "Headline figures",
    description: "The three percentages and counts under “Proof beats prompts”.",
    fields: [field("value", "Figure"), field("label", "Label")],
    schema: exactly(z.object({ value: text(8), label: text(70) }), site.metrics.length),
    defaults: site.metrics.map((m) => ({ ...m })),
  },
  roles: {
    title: "Learner roles",
    description: "The strip under the hero: “Built for ambitious people inside…”.",
    fields: [field("role", "Role")],
    schema: exactly(z.object({ role: text(20) }), site.signalRoles.length),
    defaults: site.signalRoles.map((role) => ({ role })),
  },
} satisfies Record<string, Section>;

export type SectionKey = keyof typeof SECTIONS;

export function isSectionKey(value: unknown): value is SectionKey {
  return typeof value === "string" && Object.hasOwn(SECTIONS, value);
}

/* Records → the shapes the page components use. Layout-only properties come from the code defaults. */

export type ShownProgram = Program & { visible: boolean; details: string };

export function toPrograms(items: Item[]): ShownProgram[] {
  return items.map((item) => {
    const base = programs.find((p) => p.slug === item.slug)!;
    return {
      slug: base.slug,
      track: base.track,
      name: item.name as string,
      level: item.level as string,
      summary: item.summary as string,
      meta: [item.meta1 as string, item.meta2 as string],
      priceGbp: item.priceGbp as number | null,
      featured: item.featured as boolean,
      badge: (item.badge as string) || undefined,
      visible: item.visible as boolean,
      details: (item.details as string) || "",
    };
  });
}

export function toTestimonials(items: Item[]): Testimonial[] {
  return items.map((item, i) => ({ ...testimonials[i]!, ...(item as Partial<Testimonial>) }));
}

export const toFaqs = (items: Item[]) => items as unknown as Faq[];
export const toOutcomes = (items: Item[]) => items as unknown as Outcome[];
