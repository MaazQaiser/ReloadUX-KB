import { LinkPreviewCard } from "@/components/link-preview/link-preview";
import type { Link as ProjectLink } from "@/schemas/common";
import type { Person } from "@/schemas/person";
import type { ProjectDetail } from "@/server/services/projects";
import type { VisualView } from "@/server/services/visuals";
import { LINK_GROUPS } from "@/lib/constants";
import { asLinkKind } from "@/lib/link-kind";
import { coverFirst, linkPreview } from "@/lib/link-preview";
import { formatDate, formatWeeks } from "@/lib/format";
import { groupTeamByRole } from "@/lib/team";
import { CompletenessMeter } from "./completeness-meter";
import { DetailSection, Field, FieldList, NotRecorded } from "./section";

function personName(person: Person | null) {
  if (!person) return null;
  return person.active ? person.name : `${person.name} (former)`;
}

/** A group's links, each with its hover card built from the project's own screens. */
function LinkList({ links, group, project, screens }: { links: ProjectLink[]; group: string; project: ProjectDetail["project"]; screens: VisualView[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {links.map((link) => (
        <li key={link.url}>
          <LinkPreviewCard
            url={link.url}
            title={link.label}
            kind={asLinkKind(group)}
            preview={linkPreview(link, { screens, summary: project.summary })}
            project={project.name}
          >
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-foreground/40"
            >
              {link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </LinkPreviewCard>
        </li>
      ))}
    </ul>
  );
}

export function ProjectSidebar({ detail: { project, people, completeness }, gallery }: { detail: ProjectDetail; gallery: VisualView[] }) {
  const linkGroups = LINK_GROUPS.filter(([field]) => project[field].length > 0);
  const screens = coverFirst(gallery);

  return (
    // Sections 48px apart, as in the drawer and chat answers.
    <aside className="flex min-w-0 flex-col gap-12">
      <CompletenessMeter completeness={completeness} />

      <DetailSection title="Resources" level="heading">
        <FieldList>
          <Field label="Lead designer">{personName(people.lead_designer)}</Field>
          <Field label="Designers">
            {people.designers.length > 0 ? people.designers.map(personName).join(", ") : null}
          </Field>
          <Field label="Account manager">{personName(people.account_manager)}</Field>
          {groupTeamByRole(people.team).map((group) => (
            <Field key={group.role} label={group.label}>
              {group.people.map(personName).join(", ")}
            </Field>
          ))}
          <Field label="Delivered to">
            {project.delivered_to &&
              [project.delivered_to.name, project.delivered_to.role].filter(Boolean).join(", ")}
          </Field>
        </FieldList>
      </DetailSection>

      <DetailSection title="Timeline" level="heading">
        <FieldList>
          <Field label="Started">{project.start_date && formatDate(project.start_date)}</Field>
          <Field label="Delivered">{project.delivery_date && formatDate(project.delivery_date)}</Field>
          <Field label="Duration">{project.duration_weeks && formatWeeks(project.duration_weeks)}</Field>
        </FieldList>
        {project.milestones.length > 0 && (
          <ol className="flex flex-col gap-1.5 border-l-[3px] border-pulse-rule pl-4 text-[13px]">
            {project.milestones.map((milestone) => (
              <li key={`${milestone.name}-${milestone.date.toISOString()}`}>
                <span className="text-pulse-tertiary tabular-nums">{formatDate(milestone.date)}</span> · {milestone.name}
              </li>
            ))}
          </ol>
        )}
      </DetailSection>

      <DetailSection title="Links" level="heading">
        {linkGroups.length === 0 ? (
          <p className="text-sm">
            <NotRecorded />
          </p>
        ) : (
          <FieldList>
            {linkGroups.map(([field, label]) => (
              <Field key={field} label={label}>
                <LinkList links={project[field]} group={label} project={project} screens={screens} />
              </Field>
            ))}
          </FieldList>
        )}
      </DetailSection>
    </aside>
  );
}
