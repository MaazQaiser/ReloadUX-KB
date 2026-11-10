import type { Metadata } from "next";
import { Suspense } from "react";
import { AskChat } from "@/components/ask/ask-chat";
import { getIntegrations } from "@/env";
import { Skeleton } from "@/components/ui/skeleton";
import { STARTER_QUESTIONS } from "@/lib/constants";
import { idSchema } from "@/schemas/common";
import { requireRole } from "@/server/auth";
import { loadChat } from "@/server/services/chats";

export const metadata: Metadata = { title: "home" };

/** Home is the chat: a centred welcome with suggestions, then the conversation. `?chat=` opens a saved one. */
export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<HomeSkeleton />}>
        <SignedInHome searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SignedInHome({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const user = await requireRole("viewer");
  const raw = (await searchParams).chat;
  const asked = idSchema.safeParse(Array.isArray(raw) ? raw[0] : raw);
  // Only the owner's chat opens; anything else gets a new chat and the same quiet note, so a link never says whose it was.
  const saved = asked.success ? await loadChat(user, asked.data) : null;
  const chat = saved ? { id: saved.chat.id, turns: saved.turns } : undefined;
  return (
    <AskChat
      // A different chat is a different conversation: start the screen afresh for it.
      key={chat?.id ?? "new"}
      starters={STARTER_QUESTIONS}
      name={firstName(user.name)}
      // Without Claude the answers are canned, and the screen says so.
      preview={!getIntegrations().anthropic}
      canReviewStates={user.role === "admin"}
      chat={chat}
      notice={raw !== undefined && !saved ? "That chat isn't available." : undefined}
    />
  );
}

/** Names come from Google; an email address in its place isn't a name to greet. */
function firstName(name: string): string | undefined {
  const first = name.trim().split(/\s+/)[0];
  return first && !first.includes("@") ? first : undefined;
}

function HomeSkeleton() {
  return (
    <div aria-hidden className="flex flex-1 flex-col items-center justify-center gap-4">
      <Skeleton className="h-12 w-full max-w-lg" />
      <Skeleton className="h-5 w-full max-w-sm" />
    </div>
  );
}
