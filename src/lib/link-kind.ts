import { LINK_GROUPS } from "@/lib/constants";

/**
 * The kind of place a link goes, for its hover card's look: the record's own
 * link groups (Figma, Prototype, Live, Case study, Drive), or "Link".
 */
export type LinkKind = (typeof LINK_GROUPS)[number][1] | "Link";

const KINDS = new Set<string>(LINK_GROUPS.map(([, group]) => group));

/** A group name as a kind; anything else is a plain link. */
export function asLinkKind(group: string | undefined): LinkKind {
  return group && KINDS.has(group) ? (group as LinkKind) : "Link";
}

/**
 * A kind guessed from the address, for links that arrive without their group
 * (answer cards): the tool's own host first, then the demo record's paths
 * (example.com/figma/…, /proto/…, /live/…, /drive/…, /work/…).
 */
export function guessLinkKind(url: string): LinkKind {
  let host = "";
  let path = "";
  try {
    ({ hostname: host, pathname: path } = new URL(url));
  } catch {
    return "Link";
  }
  if (/(^|\.)figma\.com$/.test(host) || path.startsWith("/figma/")) return "Figma";
  if (/(^|\.)(drive|docs)\.google\.com$/.test(host) || path.startsWith("/drive/")) return "Drive";
  if (path.startsWith("/proto")) return "Prototype";
  if (path.startsWith("/work/") || path.startsWith("/case-stud")) return "Case study";
  if (path.startsWith("/live/")) return "Live";
  return "Link";
}
