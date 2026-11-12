/**
 * The project record's two violet styles, used wherever a project is shown:
 * chat answers, the project drawer and the project page (12 Nov 2026).
 *
 * A heading names a section; a label describes the item under it. They used
 * to share one look (violet small caps), so sections didn't stand out. Now a
 * heading is the client quote's type in violet: Libre Baskerville italic at
 * body size, in sentence case. A label is small sans in violet, also sentence
 * case. Sections sit 48px apart; a heading is 16px above its content.
 */

/** A section heading: Results, Screens, What we built, Team… */
export const RECORD_HEADING = "font-heading text-base leading-relaxed font-normal italic text-pulse-accent";

/**
 * A line above a name or inside a callout: "Education · Delivered · 2025",
 * Completeness, Client-safe summary. Meta lines built from lowercase tag
 * labels add `capitalize`.
 */
export const RECORD_LABEL = "text-xs leading-4 font-bold text-pulse-accent";
