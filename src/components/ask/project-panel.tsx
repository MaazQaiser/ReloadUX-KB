"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getProjectBriefAction } from "@/app/(app)/actions";
import { ViewImageButton, type ViewerImage } from "@/components/image-viewer/image-viewer";
import { LinkedTags } from "@/components/linked-tags";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CompletenessMeter } from "@/components/project-detail/completeness-meter";
import { DetailSection, Field, FieldList, NotRecorded } from "@/components/project-detail/section";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetEyebrow, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatDate, formatWeeks } from "@/lib/format";
import { withTagLinks } from "@/lib/tag-links";
import type { ProjectBrief } from "@/server/services/project-brief";
import { ThinkingDots } from "./thinking-dots";

type Load = { state: "loading" } | { state: "ready"; brief: ProjectBrief } | { state: "error"; message: string };

/**
 * The project behind an answer card, in a side panel so the conversation stays
 * put. Details load when a card is opened and are kept for the rest of the visit.
 */
export function ProjectPanel({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const [loads, setLoads] = useState<Record<string, Load>>({});
  const requested = useRef(new Set<string>());
  // The panel opens from a card button, not a Radix trigger, so it has to hand focus back itself.
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!slug || requested.current.has(slug)) return;
    requested.current.add(slug);
    setLoads((current) => ({ ...current, [slug]: { state: "loading" } }));
    getProjectBriefAction(slug)
      .then((result) => {
        setLoads((current) => ({
          ...current,
          [slug]: result.ok ? { state: "ready", brief: result.brief } : { state: "error", message: result.message },
        }));
        // A failed load can be retried by opening the card again.
        if (!result.ok) requested.current.delete(slug);
      })
      .catch(() => {
        requested.current.delete(slug);
        setLoads((current) => ({ ...current, [slug]: { state: "error", message: "The project couldn't be loaded. Try again in a moment." } }));
      });
  }, [slug]);

  const load: Load = (slug && loads[slug]) || { state: "loading" };

  return (
    <Sheet open={slug !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="sm:max-w-lg"
        // Runs just before focus moves into the panel, while the card button still has it.
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus();
        }}
      >
        {load.state === "ready" ? (
          <BriefView brief={load.brief} />
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>{load.state === "error" ? "Project unavailable" : "Loading project…"}</SheetTitle>
              <SheetDescription>{load.state === "error" ? load.message : "Fetching the record."}</SheetDescription>
            </SheetHeader>
            {/* Pulse waits with a phrase and dots, never a shimmering skeleton. */}
            {load.state === "loading" && (
              <SheetBody>
                <p className="flex items-center gap-2 text-sm text-foreground/80">
                  Opening the record…
                  <ThinkingDots />
                </p>
              </SheetBody>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Tags as the project page shows them: grey pills in a ruled row. */
function Tags({ values }: { values: readonly string[] }) {
  if (values.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1">
      {values.map((value) => (
        <li key={value}>
          <Badge variant="secondary">{value}</Badge>
        </li>
      ))}
    </ul>
  );
}

/**
 * The record in small, in the project page's language: violet small caps over
 * ruled rows, the completeness callout, and the serif name in the header.
 */
function BriefView({ brief }: { brief: ProjectBrief }) {
  const [cover, ...screens] = brief.screens;
  // Every screen in the panel is one set in the viewer, cover first.
  const gallery: ViewerImage[] = brief.screens.map((screen) => ({ url: screen.url, caption: screen.caption, figmaLink: screen.figma_link }));

  return (
    <>
      <SheetHeader>
        <SheetEyebrow>
          {brief.industry} · {brief.status}
        </SheetEyebrow>
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle>{brief.name}</SheetTitle>
          {brief.nda && <Badge variant="outline">NDA</Badge>}
        </div>
        <SheetDescription>
          {brief.client_name ?? "Client not recorded"}
          {brief.country && ` · ${brief.country}`}
        </SheetDescription>
      </SheetHeader>

      <SheetBody className="gap-10">
        <div className="flex flex-col gap-5">
          {cover && <Screen gallery={gallery} index={0} caption={cover.caption} name={brief.name} large />}
          <p className="text-[15px] leading-[1.65]">{brief.summary}</p>
        </div>

        <CompletenessMeter completeness={brief.completeness} />

        <DetailSection as="h3" title="What it is">
          <FieldList>
            <Field label="Type">
              {brief.product_types.length > 0 ? <LinkedTags tags={withTagLinks(brief.product_types, brief.tag_links)} variant="secondary" /> : null}
            </Field>
            <Field label="Business model">{brief.business_model.length > 0 ? <Tags values={brief.business_model} /> : null}</Field>
            <Field label="AI features">{brief.ai_features.length > 0 ? <Tags values={brief.ai_features} /> : null}</Field>
            <Field label="Flows">{brief.flows.length > 0 ? <Tags values={brief.flows} /> : null}</Field>
            <Field label="Services">
              {brief.services.length > 0 ? <LinkedTags tags={withTagLinks(brief.services, brief.tag_links)} variant="secondary" /> : null}
            </Field>
          </FieldList>
        </DetailSection>

        <DetailSection as="h3" title="Personas">
          {brief.personas.length > 0 ? (
            <ul className="border-t border-pulse-rule text-[13px] leading-[1.5]">
              {brief.personas.map((persona) => (
                <li key={persona} className="border-b border-pulse-rule py-3">
                  {persona}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px]">
              <NotRecorded />
            </p>
          )}
        </DetailSection>

        {/* Names as the project page's Team list shows them. */}
        <DetailSection as="h3" title="Team">
          <FieldList>
            <Field label="Lead designer">{brief.lead_designer}</Field>
            <Field label="Designers">{brief.designers.length > 0 ? brief.designers.join(", ") : null}</Field>
            <Field label="Account manager">{brief.account_manager}</Field>
            {brief.team.map((member) => (
              <Field key={member.role} label={member.role}>
                {member.people.join(", ")}
              </Field>
            ))}
            <Field label="Delivered to">{brief.delivered_to}</Field>
          </FieldList>
        </DetailSection>

        <DetailSection as="h3" title="Timeline">
          <FieldList>
            <Field label="Started">{brief.start_date && formatDate(brief.start_date)}</Field>
            <Field label="Delivered">{brief.delivery_date && formatDate(brief.delivery_date)}</Field>
            <Field label="Duration">{brief.duration_weeks && formatWeeks(brief.duration_weeks)}</Field>
          </FieldList>
        </DetailSection>

        {(brief.what_we_did || brief.outcomes) && (
          <DetailSection as="h3" title="The work">
            <div className="flex flex-col gap-3 text-[13px] leading-[1.6] text-pulse-secondary">
              {brief.what_we_did && <p>{brief.what_we_did}</p>}
              {brief.outcomes && <p>{brief.outcomes}</p>}
            </div>
          </DetailSection>
        )}

        <DetailSection as="h3" title="Links">
          {brief.links.length > 0 ? (
            <FieldList>
              {[...new Set(brief.links.map((item) => item.group))].map((group) => (
                <Field key={group} label={group}>
                  <ul className="flex flex-col gap-1">
                    {brief.links
                      .filter((item) => item.group === group)
                      .map(({ link }) => (
                        <li key={link.url}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 underline decoration-border underline-offset-4 transition-colors duration-300 hover:decoration-foreground/40"
                          >
                            {link.label}
                            <ExternalLink aria-hidden className="size-3 text-foreground/50" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                  </ul>
                </Field>
              ))}
            </FieldList>
          ) : (
            <p className="text-[13px]">
              <NotRecorded />
            </p>
          )}
        </DetailSection>

        {screens.length > 0 && (
          <DetailSection as="h3" title="More screens">
            <ul className="grid grid-cols-2 gap-3">
              {screens.map((screen, index) => (
                <li key={screen.url}>
                  <Screen gallery={gallery} index={index + 1} caption={screen.caption} name={brief.name} />
                </li>
              ))}
            </ul>
          </DetailSection>
        )}
      </SheetBody>

      <SheetFooter>
        <Link href={`/projects/${brief.slug}`} className={buttonVariants({ className: "w-full font-bold sm:w-auto" })}>
          Open full record
          <ArrowUpRight aria-hidden />
        </Link>
      </SheetFooter>
    </>
  );
}

function Screen({ gallery, index, caption, name, large = false }: { gallery: ViewerImage[]; index: number; caption?: string; name: string; large?: boolean }) {
  const url = gallery[index]?.url ?? "";
  return (
    <ViewImageButton images={gallery} index={index} label={`View ${caption ?? `screen from ${name}`}`} className="block w-full outline-none transition-shadow duration-300 hover:shadow-pulse-soft-lg focus-visible:ring-4 focus-visible:ring-ring/15 motion-reduce:transition-none">
      {/* Square and ruled, like the sheet around it and every record image. */}
      <span className={`relative block overflow-hidden border border-pulse-rule bg-muted ${large ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
        <Image src={url} alt={caption ?? `Screenshot from ${name}`} fill sizes={large ? "512px" : "240px"} unoptimized className="object-cover object-top" />
      </span>
    </ViewImageButton>
  );
}
