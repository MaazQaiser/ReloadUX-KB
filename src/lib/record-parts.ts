import type { Project } from "@/schemas/project";

/**
 * The parts of a record worth opening it for, as a sentence lists them
 * ("the story, results in numbers, a client quote and screens"). It counts
 * what a record holds, not how good the work was, and is the one rule behind
 * "Where to start." in both the preview and the agent (docs/voice/answer-persona.md §2).
 */
export function recordParts(project: Pick<Project, "challenge" | "what_we_did" | "outcomes" | "metrics" | "testimonial" | "visuals">): string[] {
  return [
    (project.challenge || project.what_we_did || project.outcomes) && "the story",
    project.metrics.length > 0 && "results in numbers",
    project.testimonial && "a client quote",
    project.visuals.length > 0 && "screens",
  ].filter((part): part is string => Boolean(part));
}
