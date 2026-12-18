/**
 * @file src/classify.ts
 * @desc Map skill catalog: which skill a map is mostly about. Each skill's demand is put next
 *       to what a typical map of the same star rating asks for, the part above a baseline is
 *       turned into shares, and the biggest share wins. Close calls and slider-heavy aim maps
 *       are "tech". Heuristic, version 0.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import type { MapDemand } from "./sample.js";
import { relative } from "./scale.js";
import { demand, SKILLS, type Skill } from "./skills.js";

/** What a map is mostly about: one skill, or "tech" for mixed and slider-heavy maps. */
export const MAP_CATEGORIES = [
  "aim",
  "speed",
  "stamina",
  "accuracy",
  "reading",
  "precision",
  "tech",
] as const;

/** One of MAP_CATEGORIES. */
export type MapCategory = (typeof MAP_CATEGORIES)[number];

/** A map's class: the leading category, the runner-up skill and every skill's share. */
export type MapClass = {
  primary: MapCategory;
  secondary: Skill | null;
  shares: Record<Skill, number>;
};

/** The leading share must beat the runner-up by this, else the map is "tech". */
export const MIX_MARGIN = 0.08;

/** A runner-up below this share is not named as secondary. */
export const MIN_SHARE = 0.12;

/** Below this slider factor an aim map is slider-heavy and reads as "tech". */
const SLIDER_HEAVY = 0.85;

/** Relative demand under this counts for nothing; only what stands out is shared. */
const BASELINE = 0.7;

/** Hard notes at which a speed map starts to read as stamina. */
const LONG_NOTES = 1000;
/** Cap on the hard-note factor. */
const LONG_CAP = 1.5;
/** Circle size a typical map uses; precision maps are smaller. */
const PRECISION_CS = 4;

/**
 * @function classifyMap
 * @param map {MapDemand} a map after mods
 * @param mods {readonly string[]} the mods, for HD reading
 * @returns {MapClass} the primary category, the runner-up skill and shares summing to 1
 *          (all 0 when nothing stands out, which is "tech")
 */
export const classifyMap = (map: MapDemand, mods: readonly string[] = []): MapClass => {
  const rel = relative(demand(map, mods), map.stars);
  // Stamina and precision are speed and aim with a twist; judge them by the twist alone.
  rel.stamina = rel.speed * Math.sqrt(Math.min(LONG_CAP, map.speedNoteCount / LONG_NOTES));
  rel.precision = map.cs / PRECISION_CS;
  const raw = SKILLS.map((s) => Math.max(0, (Number.isFinite(rel[s]) ? rel[s] : 0) - BASELINE));
  const total = raw.reduce((n, v) => n + v, 0);
  const shares = {} as Record<Skill, number>;
  SKILLS.forEach((s, i) => {
    shares[s] = total > 0 ? (raw[i] ?? 0) / total : 0;
  });
  const ranked = [...SKILLS].sort((a, b) => shares[b] - shares[a]);
  const top = ranked[0] as Skill;
  const second = ranked[1] as Skill;
  if (total === 0) return { primary: "tech", secondary: null, shares };
  const mixed = shares[top] - shares[second] < MIX_MARGIN;
  const sliders = top === "aim" && map.sliderFactor < SLIDER_HEAVY;
  if (mixed || sliders) return { primary: "tech", secondary: top, shares };
  return { primary: top, secondary: shares[second] >= MIN_SHARE ? second : null, shares };
};
