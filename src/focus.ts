/**
 * @file src/focus.ts
 * @desc How much a map is about each sub-skill (its focus, 0 to 1) and the base demand each
 *       skill is measured in. A map counts as evidence for a sub-skill, or for alt and tech,
 *       only when its focus reaches FOCUS_MIN: a jump map says little about streams, so a
 *       player's stream read comes from stream maps alone. Heuristic.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { hasHidden, type MapDemand } from "./sample.js";
import type { MapShape } from "./shape.js";
import { type Skill, SUB_SKILLS, type SubSkill } from "./taxonomy.js";

/** Focus a map needs before it counts as evidence for a sub-skill (and for alt and tech). */
export const FOCUS_MIN = 0.5;

/** Play seconds (after the clock rate) a map needs before it asks for stamina. */
export const STAMINA_MIN_SECONDS = 60;
/** Hard notes at which stamina focus is full. */
const STAMINA_NOTES = 800;
/** Reading added when HD is on. */
const HIDDEN_READING = 0.75;
/** Circle size at which precision equals aim. */
const PRECISION_CS = 4;

const unit = (v: number): number => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));

/**
 * @function countsForStamina
 * @param map {MapDemand} a map after mods
 * @returns {boolean} whether the map is long enough to ask for stamina
 */
export const countsForStamina = (map: MapDemand): boolean => map.lengthSec >= STAMINA_MIN_SECONDS;

/**
 * @function baseDemand
 * @param map {MapDemand} a map after mods
 * @param mods {readonly string[]} the mods, for HD
 * @returns {Record<Skill, number>} each skill's demand in its own unit, before any focus gate:
 *          aim and tapping are the star parts, reading is AR (plus HD), alt is tapping, tech is
 *          the mean of aim and tapping, precision is aim scaled by CS and a little by OD
 */
export const baseDemand = (
  map: MapDemand,
  mods: readonly string[] = [],
): Record<Skill, number> => ({
  aim: map.aim,
  tapping: map.speed,
  reading: Math.max(0, map.ar) + (hasHidden(mods) ? HIDDEN_READING : 0),
  alt: map.speed,
  tech: (map.aim + map.speed) / 2,
  precision: map.aim * (map.cs / PRECISION_CS) * (0.8 + 0.2 * unit(map.od / 10)),
});

/**
 * @function subFocus
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape | undefined} its shape; without one, only sub-skills read from the
 *        difficulty (reading, precision, tapping stamina) get a focus
 * @param mods {readonly string[]} the mods, for HD
 * @returns {Record<SubSkill, number>} how much the map is about each sub-skill, 0 to 1
 */
export const subFocus = (
  map: MapDemand,
  shape: MapShape | undefined,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const s = shape;
  const sliderTech = s ? (s.sliderShare / 0.4) * ((1 - map.sliderFactor) / 0.15) : 0;
  return {
    "aim.jumps": unit((s?.jumpShare ?? 0) / 0.35),
    "aim.flow": unit((s?.flowShare ?? 0) / 0.35),
    "aim.sliders": unit(((s?.sliderShare ?? 0) / 0.4) * (1.5 - map.sliderFactor)),
    "aim.sharpAngles": unit((s?.sharpShare ?? 0) / 0.25),
    "tapping.bursts": unit((s?.burstShare ?? 0) / 0.25),
    "tapping.streams": unit((s?.streamShare ?? 0) / 0.25),
    "tapping.deathstreams": unit((s?.deathShare ?? 0) / 0.15),
    "tapping.stamina": countsForStamina(map) ? unit(map.speedNoteCount / STAMINA_NOTES) : 0,
    "reading.lowAr": map.ar < 9 ? 1 : 0,
    "reading.highAr": map.ar >= 10 ? 1 : 0,
    "reading.hidden": hasHidden(mods) ? 1 : 0,
    "alt.spacedStreams": unit((s?.spacedStreamShare ?? 0) / 0.25),
    "alt.cutStreams": unit((s?.cutStreamShare ?? 0) / 0.2),
    "alt.oddCounts": unit((s?.oddBurstShare ?? 0) / 0.15),
    "tech.rhythmChanges": unit((s?.rhythmChange ?? 0) / 0.4),
    "tech.mixedSnaps": unit((s?.snapMix ?? 0) / 0.3),
    "tech.sliderTech": unit(sliderTech),
    "precision.smallCs": unit((map.cs - 4.2) / 0.8),
    "precision.highOd": unit((map.od - 8.5) / 1.5),
  };
};

/**
 * @function skillFocus
 * @param focus {Record<SubSkill, number>} a map's sub-skill focus
 * @param skill {Skill} a skill
 * @returns {number} the largest focus among the skill's sub-skills
 */
export const skillFocus = (focus: Record<SubSkill, number>, skill: Skill): number =>
  Math.max(0, ...SUB_SKILLS[skill].map((sub) => focus[`${skill}.${sub}` as SubSkill]));
