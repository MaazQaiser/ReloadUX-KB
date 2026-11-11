import { z } from "zod";

/** Notion's rich text: runs of text, some of them links. Only what the import reads is checked. */
export const richTextSchema = z.array(
  z.object({
    plain_text: z.string(),
    href: z.string().nullish(),
  }),
);
export type RichText = z.infer<typeof richTextSchema>;

/**
 * Plain text with links kept: a run whose text isn't already its URL becomes
 * "text (url)", so the extraction can see where "Dribbble - Live" points.
 */
export function richTextToPlain(runs: RichText): string {
  return runs
    .map((run) => (run.href && run.href !== run.plain_text.trim() ? `${run.plain_text} (${run.href})` : run.plain_text))
    .join("")
    .trim();
}
