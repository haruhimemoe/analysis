/**
 * @file src/classify.ts
 * @desc Map skill catalog: which skill a map is mostly about. Each skill's demand is put next
 *       to what a typical map of the same star rating asks for (alt and tech by how much the
 *       map's shape is about them), the part above a baseline is turned into shares, and the
 *       biggest share wins. Close calls are "mixed"; slider-heavy aim maps are "tech".
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import { baseDemand, gateFocus } from "./focus.js";
import type { MapDemand } from "./sample.js";
import { relative } from "./scale.js";
import type { MapShape } from "./shape.js";
import { SKILLS, type Skill } from "./taxonomy.js";

/** What a map is mostly about: one skill, or "mixed" when no skill clearly leads. */
export const MAP_CATEGORIES = [...SKILLS, "mixed"] as const;

/** One of MAP_CATEGORIES. */
export type MapCategory = (typeof MAP_CATEGORIES)[number];

/** A map's class: the leading category, the runner-up skill and every skill's share. */
export type MapClass = {
  primary: MapCategory;
  secondary: Skill | null;
  shares: Record<Skill, number>;
};

/** The leading share must beat the runner-up by this, else the map is "mixed". */
export const MIX_MARGIN = 0.08;

/** A runner-up below this share is not named as secondary. */
export const MIN_SHARE = 0.12;

/** Below this slider factor an aim map is slider-heavy and reads as "tech". */
const SLIDER_HEAVY = 0.85;

/** Relative demand under this counts for nothing; only what stands out is shared. */
const BASELINE = 0.7;

/** Circle size a typical map uses; precision maps are smaller. */
const PRECISION_CS = 4;

/**
 * @function classifyMap
 * @param map {MapDemand} a map after mods
 * @param mods {readonly string[]} the mods, for HD reading
 * @param shape {MapShape} its shape, for alt and tech; without one they never lead
 * @returns {MapClass} the primary category, the runner-up skill and shares summing to 1
 *          (all 0 when nothing stands out, which is "mixed"). A slider-heavy aim map is "tech"
 */
export const classifyMap = (
  map: MapDemand,
  mods: readonly string[] = [],
  shape?: MapShape,
): MapClass => {
  const rel = relative(baseDemand(map, mods), map.stars);
  // alt, tech and precision are tapping and aim with a twist; judge them by the twist alone.
  rel.alt = shape ? 0.4 + gateFocus(map, shape, mods, "alt") : 0;
  rel.tech = shape ? 0.4 + gateFocus(map, shape, mods, "tech") : 0;
  rel.precision =
    shape?.tags?.precision !== undefined
      ? 0.4 + gateFocus(map, shape, mods, "precision")
      : (map.cs / PRECISION_CS) * (map.od >= 10 ? 1.05 : 1);
  const raw = SKILLS.map((s) => Math.max(0, (Number.isFinite(rel[s]) ? rel[s] : 0) - BASELINE));
  const total = raw.reduce((n, v) => n + v, 0);
  const shares = {} as Record<Skill, number>;
  SKILLS.forEach((s, i) => {
    shares[s] = total > 0 ? (raw[i] ?? 0) / total : 0;
  });
  const ranked = [...SKILLS].sort((a, b) => shares[b] - shares[a]);
  const top = ranked[0] as Skill;
  const second = ranked[1] as Skill;
  if (total === 0) return { primary: "mixed", secondary: null, shares };
  if (top === "aim" && map.sliderFactor < SLIDER_HEAVY)
    return { primary: "tech", secondary: "aim", shares };
  if (shares[top] - shares[second] < MIX_MARGIN)
    return { primary: "mixed", secondary: top, shares };
  return { primary: top, secondary: shares[second] >= MIN_SHARE ? second : null, shares };
};
