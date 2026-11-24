import { z } from "zod";
import { richTextSchema, richTextToPlain } from "./rich-text";

/** A Notion property reduced to what an import needs: text, a list of names, or a date range. */
export type PlainValue = string | string[] | { start: string; end?: string } | null;
export type PlainProperties = Record<string, PlainValue>;

/** Reads back properties staged as JSON; a value of an unexpected shape becomes null instead of failing the page. */
export const plainPropertiesSchema = z.record(
  z.string(),
  z.union([z.string(), z.array(z.string()), z.object({ start: z.string(), end: z.string().optional() }), z.null()]).catch(null),
);

const named = z.object({ name: z.string() });
const dateSchema = z.object({ start: z.string(), end: z.string().nullish() }).nullable();
const formulaSchema = z.union([
  z.object({ type: z.literal("string"), string: z.string().nullable() }),
  z.object({ type: z.literal("number"), number: z.number().nullable() }),
  z.object({ type: z.literal("boolean"), boolean: z.boolean().nullable() }),
  z.object({ type: z.literal("date"), date: dateSchema }),
]);

/** One property as Notion sends it: its type, and a value under the key of that type. */
export const notionPropertySchema = z.looseObject({ type: z.string() });
type NotionProperty = z.infer<typeof notionPropertySchema>;

function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}

/**
 * Flattens one property. Types the import has no use for (relations,
 * rollups, people's emails, timestamps) come back as null on purpose, so
 * no personal data beyond names reaches the database or the prompt.
 */
export function propertyToPlain(property: NotionProperty): PlainValue {
  const value = property[property.type];
  switch (property.type) {
    case "title":
    case "rich_text":
      return emptyToNull(richTextToPlain(richTextSchema.parse(value)));
    case "select":
    case "status":
      return named.nullable().parse(value)?.name ?? null;
    case "multi_select":
      return z.array(named).parse(value).map((option) => option.name);
    case "people":
      // Only users Notion can name; bots and unknown users are left out.
      return z
        .array(z.object({ name: z.string().nullish() }))
        .parse(value)
        .flatMap((person) => (person.name ? [person.name] : []));
    case "date": {
      const date = dateSchema.parse(value);
      return date ? { start: date.start, ...(date.end ? { end: date.end } : {}) } : null;
    }
    case "url":
    case "phone_number":
      return z.string().nullable().parse(value);
    case "number":
      return z.number().nullable().parse(value)?.toString() ?? null;
    case "checkbox":
      return z.boolean().parse(value) ? "yes" : "no";
    case "formula": {
      const formula = formulaSchema.safeParse(value);
      if (!formula.success) return null;
      const inner = formula.data;
      if (inner.type === "date") return inner.date ? { start: inner.date.start } : null;
      const raw = inner.type === "string" ? inner.string : inner.type === "number" ? inner.number : inner.boolean;
      return raw === null ? null : emptyToNull(String(raw));
    }
    default:
      return null;
  }
}

export function propertiesToPlain(properties: Record<string, NotionProperty>): PlainProperties {
  // Notion column names often carry stray spaces ("Assignee "); trim them so lookups by name work.
  return Object.fromEntries(Object.entries(properties).map(([name, property]) => [name.trim(), propertyToPlain(property)]));
}

/** True when a property holds something, for ranking rows by how complete they are. */
export function isFilled(value: PlainValue): boolean {
  if (value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "string" ? value.trim() !== "" : true;
}

export function textOf(properties: PlainProperties, name: string): string | undefined {
  const value = properties[name];
  return typeof value === "string" ? value : undefined;
}

export function listOf(properties: PlainProperties, name: string): string[] {
  const value = properties[name];
  return Array.isArray(value) ? value : [];
}

export function dateOf(properties: PlainProperties, name: string): { start: string; end?: string } | undefined {
  const value = properties[name];
  return value && typeof value === "object" && !Array.isArray(value) ? value : undefined;
}
