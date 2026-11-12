import { LinkPreviewBody, PREVIEW_CARD } from "@/components/link-preview/link-preview";
import type { LinkKind } from "@/lib/link-kind";
import type { LinkPreview } from "@/schemas/common";
import { EYEBROW } from "../pulse-classes";

/**
 * Every kind of link preview, drawn open, so the cards can be reviewed
 * without hovering in a chat. They use Admitly's seeded screens, as the chat
 * does once `pnpm db:seed` has run.
 */

const screen = (key: string, name: string) => ({ url: `/api/files/projects/admitly/${key}.jpg`, name });
const DASHBOARD = screen("57e40077-2905-5fe4-a2fe-d3970823da87", "Admissions dashboard");
const PORTAL = screen("38bd3e8f-06ca-5d5a-88c4-5812d0e2f513", "Applicant portal");
const MESSAGES = screen("4ef9865b-cea8-51c5-aceb-8534901c36e8", "Admissions messages");
const SCREENS = [PORTAL, DASHBOARD, MESSAGES];

const preview = (lead: typeof PORTAL, note: string): LinkPreview => ({
  host: "example.com",
  image: lead.url,
  screens: [lead, ...SCREENS.filter((item) => item !== lead)],
  note,
});

const EXAMPLES: { kind: LinkKind; title: string; url: string; preview?: LinkPreview }[] = [
  { kind: "Live", title: "Applicant portal", url: "https://example.com/live/admitly", preview: preview(PORTAL, "Applicant portal: live status for every step of the application, from signup to offer") },
  { kind: "Prototype", title: "Applicant prototype", url: "https://example.com/proto/admitly", preview: preview(PORTAL, "Applicant portal: live status for every step of the application, from signup to offer") },
  { kind: "Figma", title: "Review dashboard", url: "https://example.com/figma/admitly-dashboard", preview: preview(DASHBOARD, "Admissions dashboard: applications by stage and the officer's review queue") },
  { kind: "Drive", title: "Project folder", url: "https://example.com/drive/admitly", preview: preview(PORTAL, "A university admissions platform where applicants track every step of their application.") },
  { kind: "Case study", title: "Case study", url: "https://example.com/work/admitly", preview: preview(DASHBOARD, "A university admissions platform where applicants track every step of their application.") },
  { kind: "Link", title: "Brand guidelines", url: "https://example.com/brand" },
];

export function LinkPreviews() {
  return (
    <section id="link-previews" aria-labelledby="link-previews-title" className="flex scroll-mt-24 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id="link-previews-title" className={EYEBROW}>
          Link previews
        </h2>
        <p className="text-sm text-foreground/60">
          Hover or tab to any link for a moment (350ms) and its card rises: the place drawn by kind, its host, its title and a line about it. Touch skips it; a tap follows the link. Demo
          data comes from the project&apos;s own screens.
        </p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2">
        {EXAMPLES.map((example) => (
          <li key={example.kind} className={PREVIEW_CARD}>
            <LinkPreviewBody {...example} project="Admitly" />
          </li>
        ))}
      </ul>
    </section>
  );
}
