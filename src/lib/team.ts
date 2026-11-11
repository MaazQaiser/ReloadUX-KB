import { TEAM_ROLE } from "./constants";
import type { TeamRole } from "@/schemas/tags";

export interface TeamRoleGroup<P> {
  role: TeamRole;
  /** "Delivery lead": the role's label with a capital, for use as a row heading. */
  label: string;
  people: P[];
}

export function teamRoleHeading(role: TeamRole): string {
  const label = TEAM_ROLE.labels[role];
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * A team grouped by role, in the fixed TEAM_ROLE order (delivery first,
 * engineering after), keeping each role's people in the order they were
 * listed. Roles nobody holds are left out.
 */
export function groupTeamByRole<P>(team: readonly { role: TeamRole; person: P }[]): TeamRoleGroup<P>[] {
  return TEAM_ROLE.keys.flatMap((role) => {
    const people = team.filter((member) => member.role === role).map((member) => member.person);
    return people.length > 0 ? [{ role, label: teamRoleHeading(role), people }] : [];
  });
}
