import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
import { GoogleSheetsSection } from "@/components/settings/google-sheets-section";
import { NotionSection } from "@/components/settings/notion-section";
import {
  DesignReviewSection,
  EvalSection,
  IntegrationsSection,
  LibraryHealthSection,
  TagListsSection,
} from "@/components/settings/settings-sections";
import { Skeleton } from "@/components/ui/skeleton";
import { getIntegrations } from "@/env";
import { GOOGLE_CONNECT_OUTCOMES, NOTION_CONNECT_OUTCOMES } from "@/lib/constants";
import { requireRole } from "@/server/auth";
import { getLibraryHealth } from "@/server/services/analytics";
import { getGoogleStatus } from "@/server/services/google-connection";
import { getSheetSyncStatus } from "@/server/services/sheet-sync";
import { getAskAnalytics } from "@/server/services/learning";
import { getNotionStatus } from "@/server/services/notion-connection";
import { getTagCatalog } from "@/server/services/tags";

export const metadata: Metadata = { title: "settings" };

// Set by the Notion and Google callbacks; anything else in the URL is ignored.
const notionOutcomeSchema = z.enum(NOTION_CONNECT_OUTCOMES).optional().catch(undefined);
const googleOutcomeSchema = z.enum(GOOGLE_CONNECT_OUTCOMES).optional().catch(undefined);

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Admin"
        title="Settings and analytics"
        description="Which services are connected, how complete the library is, the tag lists and the agent's scores. People and access are under Users."
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <SettingsView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SettingsView({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin");
  const [health, ask, catalog, notion, google, sync, params] = await Promise.all([
    getLibraryHealth(),
    getAskAnalytics(),
    getTagCatalog(),
    getNotionStatus(),
    getGoogleStatus(),
    getSheetSyncStatus(),
    searchParams,
  ]);
  return (
    <div className="flex flex-col gap-12">
      <IntegrationsSection integrations={getIntegrations()} />
      <NotionSection status={notion} outcome={notionOutcomeSchema.parse(params.notion)} />
      <GoogleSheetsSection status={google} outcome={googleOutcomeSchema.parse(params.google)} lastRun={sync.latestRun} />
      <LibraryHealthSection health={health} ask={ask} />
      <TagListsSection catalog={catalog} />
      <EvalSection />
      <DesignReviewSection />
    </div>
  );
}
