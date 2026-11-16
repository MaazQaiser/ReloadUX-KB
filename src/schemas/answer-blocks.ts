import { z } from "zod";
import { MAX_FOLLOW_UPS, MAX_QUESTION_LENGTH } from "@/lib/constants";
import { httpUrlSchema, imageUrlSchema, metricSchema, previewedLinkSchema, shortTextSchema, slugSchema, tagLinkSchema } from "./common";

/**
 * The rich parts of an answer, shown under its text: a project brief, the
 * team, links, follow-up questions and so on. Every value is built on the
 * server from database records, already turned into display labels, never
 * written by a model (SPEC answer rule 2). Cards stay in the answer event;
 * a project_list block only refers to them by slug.
 */

const label = shortTextSchema;
const text = z.string().trim().min(1).max(4000);
const question = z.string().trim().min(1).max(MAX_QUESTION_LENGTH);
// Only paths inside the app; an answer never links anywhere a record didn't give us.
const sitePath = z.string().max(300).regex(/^\/(?!\/)/, "must be a site path");
const project = { slug: slugSchema, name: label };
const fieldGroup = z.object({ label, values: z.array(label).min(1) });
// A tag that may open the work it names (What we built). Chats saved before 12 Nov 2026 stored a tag as its
// plain label; those read back as tags without a link, so old chats still open.
const linkedTag = z.union([z.object({ label, link: tagLinkSchema.nullable() }), label.transform((value) => ({ label: value, link: null }))]);
const linkedGroup = z.object({ label, values: z.array(linkedTag).min(1) });

export const answerBlockSchema = z.discriminatedUnion("kind", [
  // The answer's cards, with how many matched and a way to browse them all.
  z.object({
    kind: z.literal("project_list"),
    heading: label.optional(),
    slugs: z.array(slugSchema).min(1).max(12),
    total: z.number().int().min(1),
    see_all: z.object({ label, href: sitePath }).optional(),
  }),
  // One project at a glance. client_safe swaps in the public summary and hides the client.
  z.object({
    kind: z.literal("brief"),
    ...project,
    client: label.nullable(),
    meta: z.array(label).max(4),
    nda: z.boolean(),
    client_safe: z.boolean(),
    summary: text,
    facts: z.array(z.object({ label, value: label })).max(8),
    metrics: z.array(metricSchema).max(6),
    testimonial: text.nullable(),
  }),
  // What was in it: flows, features, who it was for, and the problem.
  z.object({ kind: z.literal("scope"), ...project, groups: z.array(fieldGroup).max(6), challenge: text.nullable() }),
  // What we built: product types and services, then the story of the work.
  z.object({
    kind: z.literal("deliverables"),
    ...project,
    groups: z.array(linkedGroup).max(4),
    what_we_did: text.nullable(),
    outcomes: text.nullable(),
  }),
  z.object({
    kind: z.literal("team"),
    ...project,
    members: z.array(z.object({ role: label, people: z.array(label).min(1) })).max(20),
    client_contact: label.nullable(),
  }),
  z.object({ kind: z.literal("links"), ...project, groups: z.array(z.object({ group: label, links: z.array(previewedLinkSchema).min(1) })).max(6) }),
  z.object({
    kind: z.literal("visuals"),
    ...project,
    screens: z.array(z.object({ url: imageUrlSchema, caption: label.optional(), figma_link: httpUrlSchema.optional() })).max(6),
    total: z.number().int().min(0),
  }),
  // Screens across projects ("onboarding screens from healthcare apps"), each with its project, and the way into the visual library.
  z.object({
    kind: z.literal("screens"),
    items: z
      .array(
        z.object({
          url: imageUrlSchema,
          caption: label.optional(),
          flow: label.optional(),
          figma_link: httpUrlSchema.optional(),
          nda: z.boolean(),
          ...project,
        }),
      )
      .min(1)
      .max(12),
    total: z.number().int().min(1),
    see_all: z.object({ label, href: sitePath }).optional(),
  }),
  // On a No: the nearest record, what it covers and what it doesn't (Pulse scope callout).
  z.object({ kind: z.literal("closest_match"), ...project, covers: z.array(label).max(6), missing: z.array(label).min(1).max(6) }),
  // What was searched, so a No can be judged (AI-native research rule 3).
  z.object({ kind: z.literal("search_scope"), terms: z.array(label).max(8), checked: z.number().int().min(0) }),
  // Fields the record doesn't have; logged means a gap went to the review queue.
  z.object({ kind: z.literal("not_recorded"), ...project, fields: z.array(label).min(1).max(30), logged: z.boolean() }),
  // The answer is a question back, such as "which project?": one question, a few options.
  z.object({ kind: z.literal("choices"), prompt: label, options: z.array(z.object({ label, question })).min(2).max(6) }),
  z.object({ kind: z.literal("follow_ups"), questions: z.array(question).min(1).max(MAX_FOLLOW_UPS) }),
]);

export type AnswerBlock = z.infer<typeof answerBlockSchema>;
export type AnswerBlockKind = AnswerBlock["kind"];
export type BlockOf<K extends AnswerBlockKind> = Extract<AnswerBlock, { kind: K }>;
