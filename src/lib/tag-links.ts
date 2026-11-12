import { LINK_GROUPS, TAG_LINK_KINDS, type LinkField } from "@/lib/constants";
import { tagLabel, type CatalogList } from "@/lib/tag-catalog";
import type { Link, TagLink } from "@/schemas/common";

/**
 * Which of a project's own links a tag opens: "UX/UI design" the Figma file,
 * "web app" the live product. Nothing is made up: a tag with no link of its
 * kinds stays a plain tag.
 */

/** A project's links, by field, as the record keeps them. */
export type LinkRecord = Readonly<Record<LinkField, readonly Link[]>>;

/** A tag as shown, with the link it opens, if any. */
export interface LinkedTag {
  label: string;
  link: TagLink | null;
}

const GROUP_NAMES = new Map<LinkField, string>(LINK_GROUPS);

/** Words that can name the work ("dashboard", "design"); short ones like "app" or "UX" match too much. */
export const nameWords = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 4);

// The record already only takes http(s), but a link that reaches an anchor is checked again.
const isWebLink = (url: string) => /^https?:\/\//i.test(url);

/**
 * The link a tag opens. Of the links in the tag's kinds, one whose name
 * matches the tag wins ("dashboard" opens "Review dashboard"); otherwise the
 * first link of the first kind.
 */
export function tagLink(key: string, label: string, record: LinkRecord): TagLink | null {
  const kinds = TAG_LINK_KINDS[key];
  if (!kinds) return null;
  const candidates = kinds.flatMap((field) =>
    record[field].filter((link) => isWebLink(link.url)).map((link) => ({ ...link, kind: GROUP_NAMES.get(field) ?? field })),
  );
  const wanted = nameWords(label);
  return candidates.find((link) => nameWords(link.label).some((word) => wanted.includes(word))) ?? candidates[0] ?? null;
}

/** Tags already turned into labels (a project brief), each with the link the brief found for it. */
export function withTagLinks(labels: readonly string[], links: Readonly<Record<string, TagLink>>): LinkedTag[] {
  return labels.map((label) => ({ label, link: links[label] ?? null }));
}

/** A list's tags as shown, each with its link. */
export function linkedTags(keys: readonly string[], list: CatalogList, record: LinkRecord): LinkedTag[] {
  return keys.map((key) => {
    const label = tagLabel(list, key);
    return { label, link: tagLink(key, label, record) };
  });
}
