"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TAG_LIST_NAMES, USER_ROLE, type TagListName } from "@/lib/constants";
import { idSchema } from "@/schemas/common";
import { userRoleSchema } from "@/schemas/tags";
import { requireRole } from "@/server/auth";
import { libraryChanged } from "@/server/cache/invalidate";
import { disconnectGoogle } from "@/server/services/google-connection";
import { clearGoogleSpreadsheet, saveGoogleSpreadsheet, type SaveSpreadsheetError } from "@/server/services/google-sheet-source";
import { previewSheetSync, saveSheetDecisions, SYNC_ERROR_MESSAGES } from "@/server/services/sheet-sync";
import type { SyncPreview } from "@/schemas/sheet-sync";
import { disconnectNotion } from "@/server/services/notion-connection";
import { addTagValue } from "@/server/services/tags";
import { changeUserRole } from "@/server/services/users";

export type RoleFormState = { ok: boolean; message: string } | null;

const roleChangeSchema = z.object({ userId: idSchema, role: userRoleSchema });

export async function changeRoleAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = roleChangeSchema.safeParse({ userId: formData.get("userId"), role: formData.get("role") });
  if (!input.success) return { ok: false, message: "Pick a role from the list." };

  const result = await changeUserRole(admin, input.data.userId, input.data.role);
  if (!result.ok) {
    return {
      ok: false,
      message: result.error === "own_role" ? "You can't change your own role." : "That person no longer exists.",
    };
  }
  revalidatePath("/users");
  return { ok: true, message: `Saved: ${result.value.name} is now ${USER_ROLE.labels[result.value.role]}.` };
}

const addTagSchema = z.object({
  list: z.enum(TAG_LIST_NAMES as [TagListName, ...TagListName[]]),
  label: z.string().max(100),
});

export async function addTagValueAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = addTagSchema.safeParse({ list: formData.get("list"), label: formData.get("label") ?? "" });
  if (!input.success) return { ok: false, message: "Type a value to add." };

  const result = await addTagValue(admin, input.data.list, input.data.label);
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.error === "already_exists"
          ? "That value is already in the list."
          : "Use 2 to 60 characters, starting with a letter.",
    };
  }
  libraryChanged("tags");
  revalidatePath("/settings");
  return { ok: true, message: `Added “${result.value.label}”.` };
}

const disconnectNotionSchema = z.object({ connectionId: idSchema });

export async function disconnectNotionAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = disconnectNotionSchema.safeParse({ connectionId: formData.get("connectionId") });
  if (!input.success) return { ok: false, message: "That connection wasn't found. Refresh and try again." };

  const result = await disconnectNotion(admin, input.data.connectionId);
  if (!result.ok) {
    return {
      ok: false,
      message: {
        not_found: "That workspace is already disconnected. Refresh to see the current list.",
        revoke_failed: "Notion didn't confirm the disconnect, so the workspace is still connected. Try again in a moment.",
        not_configured: "Notion isn't set up on the server, so there's nothing to disconnect.",
      }[result.error],
    };
  }
  revalidatePath("/settings");
  return { ok: true, message: "Disconnected. The app can no longer read that workspace." };
}

const disconnectGoogleSchema = z.object({ connectionId: idSchema });

export async function disconnectGoogleAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = disconnectGoogleSchema.safeParse({ connectionId: formData.get("connectionId") });
  if (!input.success) return { ok: false, message: "That connection wasn't found. Refresh and try again." };

  const result = await disconnectGoogle(admin, input.data.connectionId);
  if (!result.ok) {
    return {
      ok: false,
      message: {
        not_found: "That account is already disconnected. Refresh to see the current list.",
        revoke_failed: "Google didn't confirm the disconnect, so the account is still connected. Try again in a moment.",
        not_configured: "Google Sheets isn't set up on the server, so there's nothing to disconnect.",
      }[result.error],
    };
  }
  revalidatePath("/settings");
  return { ok: true, message: "Disconnected. The app can no longer read that account's sheets." };
}

const SAVE_SPREADSHEET_MESSAGES: Record<SaveSpreadsheetError, string> = {
  invalid_ref: "Paste the sheet's link (docs.google.com/spreadsheets/d/…) or its id.",
  not_found: "Google has no spreadsheet with that id. Check the link.",
  no_access: "This Google account can't open that sheet. Share it with the account (Viewer is enough), then save again.",
  reconnect_needed: "Google no longer accepts this account's access. Disconnect and connect it again.",
  connection_not_found: "That account is no longer connected. Refresh to see the current list.",
  not_configured: "Google Sheets isn't set up on the server.",
};

const saveSpreadsheetSchema = z.object({ connectionId: idSchema, spreadsheet: z.string().max(2000) });

export async function saveGoogleSpreadsheetAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = saveSpreadsheetSchema.safeParse({ connectionId: formData.get("connectionId"), spreadsheet: formData.get("spreadsheet") ?? "" });
  if (!input.success) return { ok: false, message: SAVE_SPREADSHEET_MESSAGES.invalid_ref };

  const result = await saveGoogleSpreadsheet(admin, input.data.connectionId, input.data.spreadsheet);
  if (!result.ok) return { ok: false, message: SAVE_SPREADSHEET_MESSAGES[result.error] };
  revalidatePath("/settings");
  return { ok: true, message: `Saved. The import will read “${result.value.spreadsheet_title}”.` };
}

export async function clearGoogleSpreadsheetAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const input = disconnectGoogleSchema.safeParse({ connectionId: formData.get("connectionId") });
  if (!input.success) return { ok: false, message: SAVE_SPREADSHEET_MESSAGES.connection_not_found };

  const result = await clearGoogleSpreadsheet(admin, input.data.connectionId);
  if (!result.ok) return { ok: false, message: SAVE_SPREADSHEET_MESSAGES.connection_not_found };
  revalidatePath("/settings");
  return { ok: true, message: "Removed. Save a sheet again before the next import." };
}

export type PreviewState = { ok: true; preview: SyncPreview } | { ok: false; message: string };

/** What an import would do now; reads the sheet but writes nothing. */
export async function previewSheetSyncAction(): Promise<PreviewState> {
  await requireRole("admin");
  const result = await previewSheetSync();
  return result.ok ? { ok: true, preview: result.value } : { ok: false, message: SYNC_ERROR_MESSAGES[result.error] };
}

// The form sends every choice as JSON in one field; text that isn't JSON is an invalid form, not an error to log.
const decisionsFormSchema = z
  .string()
  .max(200_000)
  .transform((text, context) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      context.addIssue({ code: "custom", message: "not JSON" });
      return z.NEVER;
    }
  });

/** Saves the decisions for unmatched sheet rows. */
export async function saveSheetDecisionsAction(_previous: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const admin = await requireRole("admin");
  const raw = decisionsFormSchema.safeParse(formData.get("decisions"));

  const result = await saveSheetDecisions(admin.id, raw.success ? raw.data : null);
  if (!result.ok) {
    return {
      ok: false,
      message: result.error === "unknown_project" ? "One of the chosen projects no longer exists. Preview again." : "Those choices couldn't be read. Preview again.",
    };
  }
  revalidatePath("/settings");
  const { saved, cleared } = result.value;
  return { ok: true, message: `Saved ${saved} decision${saved === 1 ? "" : "s"}${cleared > 0 ? `, cleared ${cleared}` : ""}. Preview again to see the effect.` };
}
