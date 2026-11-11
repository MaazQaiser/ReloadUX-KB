import { DetailSection } from "@/components/project-detail/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { NotionConnectOutcome } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { NotionStatus } from "@/server/services/notion-connection";
import { DisconnectNotionForm } from "./disconnect-notion-form";

const OUTCOME_MESSAGES: Record<NotionConnectOutcome, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Notion is connected. The import can read the pages you shared." },
  denied: { ok: false, text: "Connection cancelled in Notion. Nothing was saved." },
  invalid_state: { ok: false, text: "That connection attempt expired or didn't start in this browser. Try Connect Notion again." },
  failed: { ok: false, text: "Notion didn't accept the connection. Try again; if it keeps failing, check the Notion client secret on the server." },
  not_configured: { ok: false, text: "Notion isn't set up on the server yet." },
};

export function NotionSection({ status, outcome }: { status: NotionStatus; outcome?: NotionConnectOutcome }) {
  const message = outcome ? OUTCOME_MESSAGES[outcome] : undefined;
  return (
    <DetailSection title="Notion">
      {message && (
        <p role="status" className={message.ok ? "text-sm text-foreground" : "text-sm text-destructive"}>
          {message.text}
        </p>
      )}
      {status.setupProblems.length > 0 ? (
        <div role="alert" className="flex flex-col gap-1 text-sm text-destructive">
          <p>The Notion setup on the server is incomplete:</p>
          <ul className="list-disc pl-5">
            {status.setupProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : !status.configured ? (
        <p className="text-sm text-muted-foreground">
          Not set up. Add NOTION_OAUTH_CLIENT_ID, NOTION_OAUTH_CLIENT_SECRET, NOTION_TOKEN_ENCRYPTION_KEY and APP_URL to the server
          environment; see .env.example.
        </p>
      ) : (
        <>
          <p className="text-sm text-soft-foreground">
            Connect a Notion workspace so the project import can read it. In Notion you choose exactly which pages the app may see.
          </p>
          {status.connections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No workspace connected yet.</p>
          ) : (
            <ul className="grid border-t border-l sm:grid-cols-2">
              {status.connections.map((connection) => {
                const workspace = connection.workspace_name ?? "this workspace";
                return (
                  <li key={connection.id} className="flex flex-col gap-3 border-r border-b p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{connection.workspace_name ?? "Untitled workspace"}</p>
                      <Badge>Connected</Badge>
                    </div>
                    {/* updated_at, not created_at: reconnecting a workspace reuses its row. */}
                    <p className="text-sm text-muted-foreground">Connected {formatDate(connection.updated_at)}</p>
                    <DisconnectNotionForm connectionId={connection.id} workspace={workspace} />
                  </li>
                );
              })}
            </ul>
          )}
          <div>
            <Button asChild size="sm">
              {/* A plain link, not next/link: this leaves the app for Notion and must not be prefetched. */}
              <a href="/api/notion/connect">{status.connections.length === 0 ? "Connect Notion" : "Connect another workspace"}</a>
            </Button>
          </div>
        </>
      )}
    </DetailSection>
  );
}
