/** Each fictional brand's logo mark: a simple shape in its own colours, on a 32px grid. */
const MARKS = {
  // Calmly: two soft overlapping petals.
  leaf: (p: string, a: string) =>
    `<rect width="32" height="32" rx="10" fill="${p}"/><path d="M9 21c0-7 5-12 13-12 0 8-5 13-13 12z" fill="${a}"/><path d="M9 21c3-4 6-6 10-8" stroke="${p}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`,
  // Ledgerly: staggered ledger lines.
  stack: (p: string, a: string) =>
    `<rect width="32" height="32" rx="9" fill="${p}"/><rect x="8" y="9" width="10" height="3.4" rx="1.7" fill="${a}"/><rect x="8" y="14.3" width="16" height="3.4" rx="1.7" fill="#fff"/><rect x="8" y="19.6" width="12" height="3.4" rx="1.7" fill="#fff" opacity=".55"/>`,
  // Peoplepath: two people joined by a path.
  path: (p: string, a: string) =>
    `<rect width="32" height="32" rx="16" fill="${p}"/><circle cx="11" cy="11.5" r="3.2" fill="#fff"/><circle cx="21" cy="20.5" r="3.2" fill="${a}"/><path d="M11 15.5c0 5 10 0 10 1.8" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  // Postwise: a spark in a gradient tile.
  spark: (p: string, a: string) =>
    `<defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#mg)"/><path d="M16 7c.6 4.6 3.4 7.4 8 8-4.6.6-7.4 3.4-8 8-.6-4.6-3.4-7.4-8-8 4.6-.6 7.4-3.4 8-8z" fill="#fff"/>`,
  // Cartwheel: a wheel with spokes.
  wheel: (p: string, a: string) =>
    `<circle cx="16" cy="16" r="15" fill="${p}"/><circle cx="16" cy="16" r="9" fill="none" stroke="${a}" stroke-width="2"/><path d="M16 7v18M7 16h18M9.6 9.6l12.8 12.8M22.4 9.6 9.6 22.4" stroke="${a}" stroke-width="1.6"/><circle cx="16" cy="16" r="2.6" fill="${a}"/>`,
  // Learnloop: an open loop.
  loop: (p: string, a: string) =>
    `<rect width="32" height="32" rx="10" fill="${p}"/><path d="M9.5 16a4 4 0 1 1 6.5 3.1L16 16a4 4 0 1 1 6.5 0" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="22.5" cy="16" r="2.2" fill="${a}"/>`,
  // Casebook: a bound volume.
  book: (p: string, a: string) =>
    `<rect width="32" height="32" rx="6" fill="${p}"/><path d="M9 8h11a3 3 0 0 1 3 3v13H12a3 3 0 0 1-3-3z" fill="none" stroke="${a}" stroke-width="1.8"/><path d="M13 8v16M16.5 13h3.5M16.5 16.5h3.5" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/>`,
  // Questline: a crest with a star.
  crest: (p: string, a: string) =>
    `<path d="M16 2 28 6.5v8.5c0 7.5-5.2 12.5-12 15-6.8-2.5-12-7.5-12-15V6.5z" fill="${p}" stroke="${a}" stroke-width="1.6"/><path d="m16 9 2 4.3 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" fill="${a}"/>`,
  // Admitly: a university arch.
  arch: (p: string, a: string) =>
    `<rect width="32" height="32" rx="8" fill="${p}"/><path d="M8 24V15a8 8 0 0 1 16 0v9" fill="none" stroke="${a}" stroke-width="2.2"/><path d="M12.5 24v-8a3.5 3.5 0 0 1 7 0v8" fill="none" stroke="#fff" stroke-width="2"/><path d="M6 24.5h20" stroke="${a}" stroke-width="2" stroke-linecap="round"/>`,
  // Fluentry: a speech bubble with a sound wave.
  bubble: (p: string, a: string) =>
    `<path d="M5 9a6 6 0 0 1 6-6h10a6 6 0 0 1 6 6v7a6 6 0 0 1-6 6h-6l-6 5v-5.3A6 6 0 0 1 5 16z" fill="${p}"/><path d="M11 12.5v2M14 10v7M17 11.5v4M20 12.5v2" stroke="${a}" stroke-width="2" stroke-linecap="round"/>`,
  // Shiftready: a shield with a check.
  shield: (p: string, a: string) =>
    `<rect width="32" height="32" rx="7" fill="${p}"/><path d="M16 6.5 23.5 9v6c0 5-3.2 8.3-7.5 10-4.3-1.7-7.5-5-7.5-10V9z" fill="${a}"/><path d="m12.4 15.8 2.6 2.6 4.8-5" stroke="${p}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
} as const;

export type MarkKind = keyof typeof MARKS;

export function mark(kind: MarkKind, primary: string, accent: string, size = 32): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${MARKS[kind](primary, accent)}</svg>`;
}
