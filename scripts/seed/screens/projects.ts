import { admitly } from "./projects/admitly";
import { calmlyCare } from "./projects/calmly-care";
import { cartwheel } from "./projects/cartwheel";
import { casebook } from "./projects/casebook";
import { fluentry } from "./projects/fluentry";
import { learnloop } from "./projects/learnloop";
import { ledgerly } from "./projects/ledgerly";
import { peoplepathHrms } from "./projects/peoplepath-hrms";
import { postwise } from "./projects/postwise";
import { questline } from "./projects/questline";
import { shiftready } from "./projects/shiftready";
import type { ProjectScreens } from "./types";

/**
 * Designed screens for every seeded project, in each fictional client's own
 * brand (scripts/seed/data.ts and education.ts). The first screen of a
 * project is its cover. Captions are plain English because they double as
 * alt text, and each flow is a FLOW key from src/lib/constants.ts.
 */
export const SCREEN_PROJECTS: ProjectScreens[] = [
  calmlyCare,
  ledgerly,
  peoplepathHrms,
  postwise,
  cartwheel,
  learnloop,
  casebook,
  questline,
  admitly,
  fluentry,
  shiftready,
];
