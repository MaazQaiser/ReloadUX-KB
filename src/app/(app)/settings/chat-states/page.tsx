import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatStatesGallery } from "@/components/ask/chat-states/chat-states-gallery";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/server/auth";

export const metadata: Metadata = { title: "chat states" };

/** Admins only: a design review page showing every state of the Ask chat with example data. */
export default function ChatStatesPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Design review"
        title="Chat states"
        description="Every state of the Ask chat, drawn by the real components with example records from the seed. Nothing on this page is saved."
      />
      <Suspense fallback={<p className="text-sm text-foreground/60">Loading the examples…</p>}>
        <AdminOnly>
          <ChatStatesGallery />
        </AdminOnly>
      </Suspense>
    </div>
  );
}

async function AdminOnly({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  return <div className="mx-auto w-full max-w-[52.5rem]">{children}</div>;
}
