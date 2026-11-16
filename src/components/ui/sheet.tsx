"use client"

import * as React from "react"
import { XIcon } from "lucide-react"
import { Dialog as SheetPrimitive } from "radix-ui"
import { cn } from "cn"
import { RECORD_LABEL } from "@/components/record-type"

function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger(props: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

/**
 * A drawer over a dimmed page, in the project record's language: a square
 * sheet flush to the screen edge, ruled on its inner edge, with the page's
 * violet light at its head. Radix handles focus trapping, Escape and scroll lock.
 */
// Which edge the sheet comes from: projects open on the right, Recent chats on the left.
const SIDES = {
  right: "right-0 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
  left: "left-0 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
} as const

function SheetContent({
  className,
  children,
  side = "right",
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: keyof typeof SIDES }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
      />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "page-aura fixed inset-y-0 z-50 flex h-full w-full max-w-md flex-col border-pulse-rule bg-background shadow-pulse-soft-lg transition ease-pulse data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:duration-300",
          SIDES[side],
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close className="absolute top-6 right-6 grid size-9 place-items-center rounded-full text-foreground/50 transition-colors duration-300 hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/15 outline-none sm:top-8 sm:right-8">
          <XIcon className="size-5" aria-hidden />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

// The project page frame's padding, a little tighter for a narrower sheet.
const INSET = "px-6 sm:px-8"

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-2 border-b border-pulse-rule pt-6 pb-6 pr-16 sm:pt-8", INSET, className)} {...props} />
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-body" className={cn("flex flex-1 flex-col overflow-y-auto py-6 sm:py-8", INSET, className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn("mt-auto flex items-center gap-3 border-t border-pulse-rule py-5", INSET, className)} {...props} />
}

/** The record's violet label above a title, as on the project page ("Education · Delivered"). */
function SheetEyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="sheet-eyebrow" className={cn(RECORD_LABEL, className)} {...props} />
}

/** The project page's serif heading, at a drawer's size. */
function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-heading text-[28px] leading-[1.1] font-bold tracking-[-0.02em] break-words", className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description data-slot="sheet-description" className={cn("text-sm leading-relaxed text-pulse-secondary", className)} {...props} />
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetEyebrow, SheetTitle, SheetDescription }
