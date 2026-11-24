import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { err, ok, type Result } from "@/lib/result";
import type { TagCatalog } from "@/lib/tag-catalog";
import {
  NOTION_EXTRACT_PROMPT_VERSION,
  notionExtractSystemPrompt,
  notionExtractUserMessage,
} from "@/server/agent/prompts/notion-extract-v1";
import { AI_CONFIG } from "./config";

/**
 * What Claude returns for one Notion page. Deliberately loose (tags are plain
 * strings): the import checks every value afterwards, so one stray tag lands
 * in "unmatched" instead of failing the whole page. Lengths are checked later
 * too, by the project schema.
 */
export const extractionSchema = z.object({
  client_name: z.string().nullable(),
  country: z.string().nullable(),
  industry: z.string(),
  product_types: z.array(z.string()),
  services: z.array(z.string()),
  ai_features: z.array(z.string()),
  flows: z.array(z.string()),
  business_model: z.array(z.string()),
  personas: z.array(z.string()),
  summary: z.string(),
  challenge: z.string().nullable(),
  what_we_did: z.string().nullable(),
  outcomes: z.string().nullable(),
  testimonial: z.string().nullable(),
  links: z.array(
    z.object({ kind: z.enum(["live", "case_study", "figma", "prototype", "drive"]), label: z.string(), url: z.string() }),
  ),
  metrics: z.array(z.object({ label: z.string(), value: z.string() })),
  unmatched: z.array(z.object({ field: z.string(), value: z.string() })),
  conflicts: z.array(z.string()),
  sources: z.array(z.object({ field: z.string(), source: z.string() })),
});
export type Extraction = z.infer<typeof extractionSchema>;

export type ExtractError = "refused" | "truncated" | "invalid_output" | "api_error";

export interface ExtractInput {
  row: Record<string, unknown>;
  markdown: string;
  truncated: boolean;
}

export interface ExtractResult {
  extraction: Extraction;
  /** The model that answered; a refusal fallback can switch it. */
  model: string;
  promptVersion: string;
}

/** The text of the reply, or null when there is none. */
function replyText(content: Anthropic.Beta.BetaContentBlock[]): string | null {
  const texts = content.flatMap((block) => (block.type === "text" ? [block.text] : []));
  return texts.length > 0 ? texts.join("") : null;
}

/** Reads one Notion page with Claude. Expected failures come back typed; the caller records them on the page. */
export async function extractProject(
  client: Anthropic,
  catalog: TagCatalog,
  input: ExtractInput,
): Promise<Result<ExtractResult, { kind: ExtractError; detail: string }>> {
  const { model, effort, maxTokens, timeoutMs } = AI_CONFIG.notionImport;
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create(
      {
        model,
        max_tokens: maxTokens,
        betas: [AI_CONFIG.notionImport.fallbackBeta],
        fallbacks: "default",
        output_config: { effort, format: betaZodOutputFormat(extractionSchema) },
        // Cached across the pages of a run: it depends only on the tag catalog.
        system: [{ type: "text", text: notionExtractSystemPrompt(catalog), cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: notionExtractUserMessage(input.row, input.markdown, input.truncated) }],
      },
      { timeout: timeoutMs },
    );
  } catch (error) {
    // The SDK has already retried rate limits and server errors with backoff.
    return err({ kind: "api_error", detail: error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 300) : "unknown error" });
  }

  if (response.stop_reason === "refusal") return err({ kind: "refused", detail: response.stop_details?.category ?? "no category" });
  if (response.stop_reason === "max_tokens") return err({ kind: "truncated", detail: `stopped at ${maxTokens} tokens` });

  const text = replyText(response.content);
  let parsed: unknown;
  try {
    parsed = text === null ? null : JSON.parse(text);
  } catch {
    return err({ kind: "invalid_output", detail: "reply was not JSON" });
  }
  const extraction = extractionSchema.safeParse(parsed);
  if (!extraction.success) {
    return err({ kind: "invalid_output", detail: extraction.error.issues.map((issue) => issue.path.join(".")).join(", ").slice(0, 300) });
  }
  return ok({ extraction: extraction.data, model: response.model, promptVersion: NOTION_EXTRACT_PROMPT_VERSION });
}
