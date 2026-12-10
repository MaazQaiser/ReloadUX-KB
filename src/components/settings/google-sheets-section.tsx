import { DetailSection } from "@/components/project-detail/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GoogleConnectOutcome } from "@/lib/constants";
import type { SheetImportRun } from "@/schemas/sheet-sync";
import { formatDate } from "@/lib/format";
import type { GoogleStatus } from "@/server/services/google-connection";
import { DisconnectGoogleForm } from "./disconnect-google-form";
import { GoogleSpreadsheetForm } from "./google-spreadsheet-form";
import { SheetSyncPanel } from "./sheet-sync-panel";

const OUTCOME_MESSAGES: Record<GoogleConnectOutcome, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Google Sheets is connected. The import can read the sheets this account can open." },
  denied: { ok: false, text: "Connection cancelled in Google. Nothing was saved." },
  invalid_state: { ok: false, text: "That connection attempt expired or didn't start in this browser. Try Connect Google Sheets again." },
  missing_scope: {
    ok: false,
    text: "Google didn't grant access to Sheets, so nothing was saved. Try again and leave “See all your Google Sheets spreadsheets” ticked.",
  },
  failed: { ok: false, text: "Google didn't accept the connection. Try again; if it keeps failing, check the Google client secret on the server." },
  not_configured: { ok: false, text: "Google Sheets isn't set up on the server yet." },
};

export function GoogleSheetsSection({
  status,
  outcome,
  lastRun,
}: {
  status: GoogleStatus;
  outcome?: GoogleConnectOutcome;
  lastRun: SheetImportRun | null;
}) {
  const message = outcome ? OUTCOME_MESSAGES[outcome] : undefined;
  return (
    <DetailSection title="Google Sheets">
      {message && (
        <p role="status" className={message.ok ? "text-sm text-foreground" : "text-sm text-destructive"}>
          {message.text}
        </p>
      )}
      {status.setupProblems.length > 0 ? (
        <div role="alert" className="flex flex-col gap-1 text-sm text-destructive">
          <p>The Google Sheets setup on the server is incomplete:</p>
          <ul className="list-disc pl-5">
            {status.setupProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : !status.configured ? (
        <p className="text-sm text-muted-foreground">
          Not set up. Add GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_TOKEN_ENCRYPTION_KEY and APP_URL to the server
          environment; see .env.example.
        </p>
      ) : (
        <>
          <p className="text-sm text-soft-foreground">
            Connect a Google account that can open the portfolio sheet, so the project import can read it. The app only asks to read
            spreadsheets; it can&apos;t change them or see other Drive files.
          </p>
          {status.connections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No Google account connected yet.</p>
          ) : (
            <ul className="grid border-t border-l sm:grid-cols-2">
              {status.connections.map((connection) => (
                <li key={connection.id} className="flex flex-col gap-3 border-r border-b p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium break-all">{connection.email}</p>
                    <Badge>Connected</Badge>
                  </div>
                  {/* connected_at: reconnecting reuses the row, and a token refresh moves updated_at. */}
                  <p className="text-sm text-muted-foreground">Connected {formatDate(connection.connected_at)}</p>
                  <GoogleSpreadsheetForm
                    connectionId={connection.id}
                    saved={
                      connection.spreadsheet_id
                        ? { id: connection.spreadsheet_id, title: connection.spreadsheet_title ?? "Untitled spreadsheet" }
                        : undefined
                    }
                  />
                  <DisconnectGoogleForm connectionId={connection.id} account={connection.email} />
                </li>
              ))}
            </ul>
          )}
          {status.connections.some((connection) => connection.spreadsheet_id) && <SheetSyncPanel lastRun={lastRun} />}
          <div>
            <Button asChild size="sm">
              {/* A plain link, not next/link: this leaves the app for Google and must not be prefetched. */}
              <a href="/api/google/connect">{status.connections.length === 0 ? "Connect Google Sheets" : "Connect another account"}</a>
            </Button>
          </div>
        </>
      )}
    </DetailSection>
  );
}
