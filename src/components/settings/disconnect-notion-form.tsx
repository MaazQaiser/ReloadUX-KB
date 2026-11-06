"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { disconnectNotionAction, type RoleFormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";

/** Two steps, because disconnecting cuts the app off from the workspace until someone reconnects. */
export function DisconnectNotionForm({ connectionId, workspace }: { connectionId: string; workspace: string }) {
  const [state, action, pending] = useActionState<RoleFormState, FormData>(disconnectNotionAction, null);
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // The button that was clicked is replaced, so move focus to its successor for keyboard users.
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  return (
    <form action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="connectionId" value={connectionId} />
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button ref={confirmRef} type="submit" size="sm" variant="destructive" disabled={pending}>
            {pending ? "Disconnecting…" : `Yes, disconnect ${workspace}`}
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(true)}>
          Disconnect
        </Button>
      )}
      {state && (
        <p role="status" className={state.ok ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
