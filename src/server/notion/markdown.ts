import { z } from "zod";
import { richTextSchema, richTextToPlain } from "./rich-text";

/** A block as the API sends it, plus the children the client fetched for it. */
export interface BlockNode {
  type: string;
  value: unknown;
  children: BlockNode[];
}

const textBlock = z.looseObject({ rich_text: richTextSchema });
const todoBlock = textBlock.extend({ checked: z.boolean().optional() });
const codeBlock = textBlock.extend({ language: z.string().optional() });
const linkBlock = z.looseObject({ url: z.string() });
const titleBlock = z.looseObject({ title: z.string() });
const tableRowBlock = z.looseObject({ cells: z.array(richTextSchema) });
const mediaBlock = z.looseObject({
  type: z.string(),
  caption: richTextSchema.optional(),
  // Only external links are kept: files hosted by Notion get signed URLs that expire within the hour.
  external: z.object({ url: z.string() }).optional(),
});

function text(schema: typeof textBlock, value: unknown): string {
  const parsed = schema.safeParse(value);
  return parsed.success ? richTextToPlain(parsed.data.rich_text) : "";
}

function line(node: BlockNode, number: number): string | null {
  const { type, value } = node;
  switch (type) {
    case "paragraph":
      return text(textBlock, value);
    case "heading_1":
      return `# ${text(textBlock, value)}`;
    case "heading_2":
      return `## ${text(textBlock, value)}`;
    case "heading_3":
      return `### ${text(textBlock, value)}`;
    case "bulleted_list_item":
    case "toggle":
      return `- ${text(textBlock, value)}`;
    case "numbered_list_item":
      return `${number}. ${text(textBlock, value)}`;
    case "to_do": {
      const todo = todoBlock.safeParse(value);
      return todo.success ? `- [${todo.data.checked ? "x" : " "}] ${richTextToPlain(todo.data.rich_text)}` : null;
    }
    case "quote":
    case "callout":
      return `> ${text(textBlock, value)}`;
    case "code": {
      const code = codeBlock.safeParse(value);
      return code.success ? `\`\`\`${code.data.language ?? ""}\n${richTextToPlain(code.data.rich_text)}\n\`\`\`` : null;
    }
    case "divider":
      return "---";
    case "bookmark":
    case "embed":
    case "link_preview": {
      const link = linkBlock.safeParse(value);
      return link.success ? link.data.url : null;
    }
    case "child_page":
    case "child_database": {
      const title = titleBlock.safeParse(value);
      return title.success ? `(sub-page: ${title.data.title})` : null;
    }
    case "table_row": {
      const row = tableRowBlock.safeParse(value);
      return row.success ? `| ${row.data.cells.map(richTextToPlain).join(" | ")} |` : null;
    }
    case "image":
    case "video":
    case "file":
    case "pdf": {
      const media = mediaBlock.safeParse(value);
      if (!media.success) return `[${type}]`;
      const caption = media.data.caption ? richTextToPlain(media.data.caption) : "";
      return [`[${type}${caption ? `: ${caption}` : ""}]`, media.data.external?.url].filter(Boolean).join(" ");
    }
    default:
      // column_list, column, table and synced blocks only hold children; unknown types say nothing.
      return null;
  }
}

const INDENTED = new Set(["bulleted_list_item", "numbered_list_item", "to_do", "toggle"]);

function render(nodes: BlockNode[], indent: string, out: string[]): void {
  let number = 0;
  for (const node of nodes) {
    number = node.type === "numbered_list_item" ? number + 1 : 0;
    const rendered = line(node, number);
    if (rendered !== null && rendered.trim() !== "") out.push(`${indent}${rendered.replace(/\n/g, `\n${indent}`)}`);
    render(node.children, INDENTED.has(node.type) ? `${indent}  ` : indent, out);
  }
}

/**
 * The page as markdown for the extraction prompt. Cut at `maxChars` and
 * reported, never silently: a cut page may be missing facts.
 */
export function blocksToMarkdown(nodes: BlockNode[], maxChars: number): { markdown: string; truncated: boolean } {
  const out: string[] = [];
  render(nodes, "", out);
  const markdown = out.join("\n");
  if (markdown.length <= maxChars) return { markdown, truncated: false };
  return { markdown: markdown.slice(0, maxChars), truncated: true };
}
