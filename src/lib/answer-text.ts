import { ANSWER_VERDICT } from "@/lib/constants";
import { toPlainText } from "@/lib/rich-text";
import type { AnswerBlock } from "@/schemas/answer-blocks";
import type { AnswerProject, AnswerVerdict } from "@/schemas/answer";

/**
 * An answer as plain text for the clipboard: the reply, then each project
 * with its links, ready to paste into a message to a client or colleague.
 * A client-safe answer copies only the public summary, so nothing internal
 * leaves by accident. On screen the badge says Yes, Partly or No above the
 * text; pasted, that word leads the text instead.
 */
export function answerAsText({
  text,
  projects,
  blocks,
  verdict = null,
}: {
  text: string;
  projects: readonly AnswerProject[];
  blocks: readonly AnswerBlock[];
  verdict?: AnswerVerdict | null;
}): string {
  const clientSafe = blocks.find((block) => block.kind === "brief" && block.client_safe);
  if (clientSafe?.kind === "brief") return `${clientSafe.name}: ${clientSafe.summary}`;

  const plain = toPlainText(text);
  const word = verdict ? ANSWER_VERDICT.labels[verdict] : null;
  const lines = [word && !plain.startsWith(word) ? `${word}. ${plain}` : plain];
  for (const project of projects) {
    const about = [project.client_name, project.year].filter(Boolean).join(", ");
    lines.push("", `${project.name}${about ? ` (${about})` : ""}: ${project.why}`);
    for (const link of project.links) lines.push(`${link.label}: ${link.url}`);
  }
  for (const block of blocks) {
    if (block.kind === "links") {
      lines.push("", `${block.name} links`);
      for (const { group, links } of block.groups) for (const link of links) lines.push(`${group}, ${link.label}: ${link.url}`);
    }
    if (block.kind === "team") {
      lines.push("", `${block.name} team`);
      for (const member of block.members) lines.push(`${member.role}: ${member.people.join(", ")}`);
    }
  }
  return lines.join("\n").trim();
}

/**
 * The NDA projects an answer's copied text would carry, so Copy can warn
 * before it reaches a client. A client-safe answer carries none.
 */
export function ndaProjectsIn({ projects, blocks }: { projects: readonly AnswerProject[]; blocks: readonly AnswerBlock[] }): string[] {
  if (blocks.some((block) => block.kind === "brief" && block.client_safe)) return [];
  const names = [
    ...projects.filter((project) => project.nda).map((project) => project.name),
    ...blocks.flatMap((block) => {
      if (block.kind === "brief") return block.nda ? [block.name] : [];
      if (block.kind === "screens") return block.items.filter((item) => item.nda).map((item) => item.name);
      return [];
    }),
  ];
  return [...new Set(names)];
}

