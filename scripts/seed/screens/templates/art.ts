/**
 * Flat product illustrations for the shop screens, standing in for product
 * photos so a render needs no network. Each is drawn on a 120px square.
 */
const shadow = (cx = 60, w = 34) => `<ellipse cx="${cx}" cy="100" rx="${w}" ry="5" fill="#000" opacity=".08"/>`;

const ART = {
  mug: () =>
    `${shadow(56, 30)}<path d="M84 52h6a10 10 0 0 1 0 20h-6" fill="none" stroke="#D9C7AE" stroke-width="6"/><rect x="30" y="40" width="56" height="58" rx="10" fill="#EADCC6"/><rect x="30" y="40" width="56" height="16" rx="8" fill="#5F7F72"/><rect x="30" y="50" width="56" height="6" fill="#5F7F72"/><path d="M38 66v24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`,
  planter: () =>
    `${shadow(60, 28)}<path d="M60 52c-14-22-30-20-34-12 10 0 22 4 34 12z" fill="#4E7A55"/><path d="M60 52c10-26 28-28 34-20-12 2-24 10-34 20z" fill="#6B9A6F"/><path d="M60 54c-4-18 2-32 8-38 2 12-2 26-8 38z" fill="#3E6A47"/><path d="M36 56h48l-6 42H42z" fill="#C8754E"/><rect x="33" y="52" width="54" height="9" rx="3" fill="#B5643F"/>`,
  carafe: () =>
    `${shadow(60, 22)}<path d="M52 18h16v18c12 6 16 16 16 30 0 18-10 32-24 32S36 84 36 66c0-14 4-24 16-30z" fill="#DCEBF0" opacity=".9"/><path d="M38 62h44c1 20-8 34-22 34S37 82 38 62z" fill="#A9CFDC"/><rect x="50" y="14" width="20" height="6" rx="3" fill="#B9D3DB"/><path d="M45 44c-4 6-5 12-5 18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  lamp: () =>
    `${shadow(60, 26)}<path d="M38 22h44l10 30H28z" fill="#F1D9A7"/><path d="M28 52h64" stroke="#E2C27F" stroke-width="3"/><rect x="58" y="52" width="4" height="36" fill="#3A3A3A"/><rect x="42" y="88" width="36" height="9" rx="4.5" fill="#3A3A3A"/>`,
  cushion: () =>
    `${shadow(60, 36)}<path d="M24 34c12-6 60-6 72 0 4 18 4 38 0 56-12 6-60 6-72 0-4-18-4-38 0-56z" fill="#D88C6A"/><path d="M30 42c10-4 50-4 60 0 3 14 3 28 0 42-10 4-50 4-60 0-3-14-3-28 0-42z" fill="none" stroke="#F3C9B5" stroke-width="1.6" stroke-dasharray="3 4"/><circle cx="60" cy="62" r="4" fill="#B96E4E"/>`,
  board: () =>
    `${shadow(60, 38)}<rect x="22" y="40" width="72" height="50" rx="14" fill="#C99A64"/><rect x="88" y="58" width="22" height="14" rx="7" fill="#C99A64"/><circle cx="102" cy="65" r="3" fill="#F4ECE1"/><path d="M32 54c14-3 36-3 52 0M32 66c16-3 34-3 50 0M34 78c14-2 30-2 44 0" stroke="#B5844F" stroke-width="1.6" fill="none"/>`,
  candle: () =>
    `${shadow(60, 24)}<path d="M60 18c6 8 6 14 0 18-6-4-6-10 0-18z" fill="#F4A53B"/><path d="M60 26c2 4 2 7 0 9-2-2-2-5 0-9z" fill="#FFE29A"/><rect x="58.8" y="34" width="2.4" height="8" fill="#3A3A3A"/><rect x="38" y="42" width="44" height="56" rx="8" fill="#2F3B35"/><rect x="38" y="60" width="44" height="22" fill="#EFE6D6"/><path d="M46 68h28M50 74h20" stroke="#2F3B35" stroke-width="1.6"/>`,
  throw: () =>
    `${shadow(60, 40)}<rect x="20" y="44" width="80" height="50" rx="8" fill="#E7D8C3"/><path d="M20 58h80M20 72h80" stroke="#C2563A" stroke-width="5"/><path d="M20 44c10-10 70-10 80 0" fill="#D9C7AE"/><path d="M24 94v6M32 94v6M40 94v6M48 94v6M56 94v6M64 94v6M72 94v6M80 94v6M88 94v6M96 94v6" stroke="#C9B79E" stroke-width="2"/>`,
  vase: () =>
    `${shadow(60, 22)}<path d="M54 30c-8-14-4-20 0-22M66 30c8-14 4-20 0-22M60 30V6" stroke="#7B8F5A" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="54" cy="8" r="5" fill="#E9B44C"/><circle cx="66" cy="8" r="5" fill="#E07A5F"/><circle cx="60" cy="5" r="5" fill="#F2D5A0"/><path d="M52 30h16v8c14 6 18 20 14 36-3 14-12 24-22 24S41 88 38 74c-4-16 0-30 14-36z" fill="#3F6E8C"/><path d="M45 52c-3 8-3 16 0 24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`,
  bowl: () =>
    `${shadow(60, 40)}<path d="M18 54h84c0 24-18 42-42 42S18 78 18 54z" fill="#E9E1D3"/><ellipse cx="60" cy="54" rx="42" ry="8" fill="#D6CBB8"/><path d="M26 66c8 14 22 22 34 22" stroke="#B38C5C" stroke-width="3" fill="none" stroke-linecap="round"/>`,
} as const;

export type ArtKind = keyof typeof ART;

export function art(kind: ArtKind, size = 120): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">${ART[kind]()}</svg>`;
}
