import type { LinkPreview } from "@/schemas/common";
import { nameWords, type LinkedTag } from "./tag-links";

/**
 * What a link's hover card shows, built from the record alone: the host, the
 * project screen that best matches the link ("Review dashboard" gets the
 * dashboard screen, else the cover), up to three screens for the Figma canvas
 * and the Drive folder, and a line about it. Nothing is fetched or invented;
 * a later version can fill the same shape from the page's own title,
 * description and image.
 */

const NOTE_LENGTH = 140;
const MAX_SCREENS = 3;

interface Screen {
  url: string;
  caption?: string;
}

/** The host people recognise: "figma.com", not "https://www.figma.com/file/…". */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A screen's short name: its caption up to the colon ("Admissions dashboard"). */
export function screenName(caption: string | undefined): string | undefined {
  const name = caption?.split(":")[0]?.trim();
  return name || undefined;
}

function clip(text: string): string {
  if (text.length <= NOTE_LENGTH) return text;
  const cut = text.slice(0, NOTE_LENGTH);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 1)).replace(/[,.;:]$/, "")}…`;
}

export function linkPreview(link: { label: string; url: string }, record: { screens: readonly Screen[]; summary?: string }): LinkPreview {
  const wanted = nameWords(link.label);
  const match = record.screens.find((screen) => nameWords(screen.caption ?? "").some((word) => wanted.includes(word)));
  const lead = match ?? record.screens[0];
  // The matching screen first, then the rest in their own order.
  const screens = [...(lead ? [lead] : []), ...record.screens.filter((screen) => screen !== lead)].slice(0, MAX_SCREENS);
  const note = match?.caption ?? record.summary;
  return {
    host: linkHost(link.url),
    ...(lead && { image: lead.url }),
    screens: screens.map((screen) => ({ url: screen.url, ...(screenName(screen.caption) && { name: screenName(screen.caption) }) })),
    ...(note && { note: clip(note) }),
  };
}

/** A gallery with its cover first, as previews and the brief use it. */
export function coverFirst<T extends { is_cover: boolean }>(gallery: readonly T[]): T[] {
  return [...gallery.filter((visual) => visual.is_cover), ...gallery.filter((visual) => !visual.is_cover)];
}

/** Tags with their links' hover cards, for pages that build tags from the record themselves. */
export function withPreviews(tags: readonly LinkedTag[], record: { screens: readonly Screen[]; summary?: string }): LinkedTag[] {
  return tags.map((tag) => (tag.link ? { ...tag, link: { ...tag.link, preview: linkPreview(tag.link, record) } } : tag));
}

/** A screen's own Figma frame link: the screen is the preview. */
export function framePreview(frameUrl: string, screen: Screen): LinkPreview {
  const name = screenName(screen.caption);
  return {
    host: linkHost(frameUrl),
    image: screen.url,
    screens: [{ url: screen.url, ...(name && { name }) }],
    ...(screen.caption && { note: clip(screen.caption) }),
  };
}
