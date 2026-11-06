import type { ProjectInput } from "@/schemas/project";
import type { TeamRole } from "@/schemas/tags";

/** People are referenced by slug here; the seed swaps in their ids. */
export type SeedProject = Omit<ProjectInput, "lead_designer" | "designers" | "account_manager" | "team"> & {
  lead_designer: string;
  designers?: string[];
  account_manager?: string;
  team?: { person: string; role: TeamRole }[];
};

/** Every seed link points at example.com: none of these clients are real. */
export const link = (label: string, path: string) => ({ label, url: `https://example.com/${path}` });
