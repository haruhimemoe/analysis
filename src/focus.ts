/**
 * @file src/focus.ts
 * @desc How much a map is about each sub-skill (its focus, 0 to 1) and the base demand each
 *       skill is measured in. A map counts as evidence for a sub-skill, or for alt and tech,
 *       only when its focus reaches FOCUS_MIN: a jump map says little about streams, so a
 *       player's stream read comes from stream maps alone. When the shape carries tag
 *       confidences (0.4.0), the tagged sub-skills and the alt, tech and precision gates read
 *       them (rescaled by tagFocus so a tag's threshold sits at FOCUS_MIN); otherwise the
 *       0.3.0 share heuristics stand.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Mon Dec 21, 2026
 */

import { hasHidden, type MapDemand } from "./sample.js";
import type { MapShape } from "./shape.js";
import { type TagId, tagFocus } from "./tags.js";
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

/** Sub-skills read from a tag when the shape has tags. */
const SUB_TAGS: Partial<Record<SubSkill, TagId>> = {
  "aim.jumps": "jumps",
  "aim.flow": "flowAim",
  "aim.sharpAngles": "sharpJumps",
  "tapping.bursts": "bursts",
  "tapping.streams": "streams",
  "tapping.stamina": "stamina",
  "alt.spacedStreams": "spacedStreams",
  "tech.sliderTech": "sliderTech",
};

/** Skills gated by their own tag when the shape has tags. */
const SKILL_TAGS: Partial<Record<Skill, TagId>> = {
  alt: "alt",
  tech: "tech",
  precision: "precision",
};

const shareFocus = (map: MapDemand, s: MapShape | undefined, mods: readonly string[]) => {
  const sliderTech = s ? (s.sliderShare / 0.4) * ((1 - map.sliderFactor) / 0.15) : 0;
  return {
    "aim.jumps": unit((s?.jumpShare ?? 0) / 0.35),
    "aim.flow": unit((s?.flowShare ?? 0) / 0.35),
    "aim.sliders": unit(((s?.sliderShare ?? 0) / 0.4) * (1.5 - map.sliderFactor)),
    "aim.sharpAngles": unit((s?.sharpShare ?? 0) / 0.25),
    "tapping.bursts": unit((s?.burstShare ?? 0) / 0.25),
    "tapping.streams": unit((s?.streamShare ?? 0) / 0.25),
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
    "precision.highOd": unit((map.od - 8.5) / 1.5),
  } satisfies Record<SubSkill, number>;
};

/**
 * @function subFocus
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape | undefined} its shape; without one, only sub-skills read from the
 *        difficulty (reading, precision, tapping stamina) get a focus. With tags, the tagged
 *        sub-skills read them; stamina still needs STAMINA_MIN_SECONDS of play
 * @param mods {readonly string[]} the mods, for HD
 * @returns {Record<SubSkill, number>} how much the map is about each sub-skill, 0 to 1
 */
export const subFocus = (
  map: MapDemand,
  shape: MapShape | undefined,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const out: Record<SubSkill, number> = shareFocus(map, shape, mods);
  const tags = shape?.tags;
  if (!tags) return out;
  for (const [sub, tag] of Object.entries(SUB_TAGS) as [SubSkill, TagId][]) {
    const c = tags[tag];
    if (c !== undefined) out[sub] = tagFocus(tag, c);
  }
  if (!countsForStamina(map)) out["tapping.stamina"] = 0;
  return out;
};

/**
 * @function gateFocus
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape | undefined} its shape
 * @param mods {readonly string[]} the mods
 * @param skill {Skill} a skill
 * @returns {number} the focus that gates the skill: its own tag (alt, tech, precision) when the
 *          shape has it, else the largest focus among its sub-skills (skillFocus)
 */
export const gateFocus = (
  map: MapDemand,
  shape: MapShape | undefined,
  mods: readonly string[],
  skill: Skill,
): number => {
  const tag = SKILL_TAGS[skill];
  const c = tag ? shape?.tags?.[tag] : undefined;
  if (tag && c !== undefined) return tagFocus(tag, c);
  return skillFocus(subFocus(map, shape, mods), skill);
};

/**
 * @function skillFocus
 * @param focus {Record<SubSkill, number>} a map's sub-skill focus
 * @param skill {Skill} a skill
 * @returns {number} the largest focus among the skill's sub-skills
 */
export const skillFocus = (focus: Record<SubSkill, number>, skill: Skill): number =>
  Math.max(0, ...SUB_SKILLS[skill].map((sub) => focus[`${skill}.${sub}` as SubSkill]));
