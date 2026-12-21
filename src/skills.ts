/**
 * @file src/skills.ts
 * @desc How much of each skill a map asks for (demand), and how much of each a score shows
 *       (shown = demand scaled by how well it was played). Every skill is in its own unit, so
 *       compare a skill only with the same skill: a player's aim with a map's aim. alt and
 *       tech are gated: a map asks for them only when its shape is mostly about them. These
 *       are v0 heuristics built on difficulty attributes and map shape, not a ground truth.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { baseDemand, FOCUS_MIN, gateFocus } from "./focus.js";
import type { MapDemand, Sample } from "./sample.js";
import type { MapShape } from "./shape.js";
import { SKILLS, type Skill } from "./taxonomy.js";

export {
  countsForStamina,
  FOCUS_MIN,
  STAMINA_MIN_SECONDS,
} from "./focus.js";
export {
  parentOf,
  SKILL_TIERS,
  SKILLS,
  type Skill,
  SUB_SKILL_IDS,
  SUB_SKILLS,
  type SubSkill,
  TIERS,
  type Tier,
  tierOf,
} from "./taxonomy.js";

/** A number per skill. */
export type SkillValues = Record<Skill, number>;

/** Skills a map asks for only when its focus on them reaches FOCUS_MIN. */
const GATED: ReadonlySet<Skill> = new Set(["alt", "tech"]);

/**
 * @function demand
 * @param map {MapDemand} a map after mods
 * @param mods {readonly string[]} the mods, for HD
 * @param shape {MapShape} its shape; without one, alt and tech are 0. With tags, alt, tech
 *        and precision are asked for only when their tag reaches its threshold
 * @returns {SkillValues} how much of each skill the map asks for
 */
export const demand = (
  map: MapDemand,
  mods: readonly string[] = [],
  shape?: MapShape,
): SkillValues => {
  const base = baseDemand(map, mods);
  const out = {} as SkillValues;
  for (const skill of SKILLS) {
    const gated =
      GATED.has(skill) || (skill === "precision" && shape?.tags?.precision !== undefined);
    out[skill] = !gated || gateFocus(map, shape, mods, skill) >= FOCUS_MIN ? base[skill] : 0;
  }
  return out;
};

/** How a sample's misses and breaks are judged. */
export type ExecutionOptions = { ignoreChokes?: boolean };

/**
 * @function execution
 * @param sample {Sample} a score
 * @param options {ExecutionOptions} ignoreChokes judges only the pass
 * @returns {number} 0 to 1: how cleanly the map was played
 */
export const execution = (sample: Sample, options: ExecutionOptions = {}): number => {
  const pass = sample.passed ? 1 : 0.5;
  if (options.ignoreChokes) return pass;
  const combo = Math.min(1, sample.combo / sample.maxCombo) ** 0.3;
  return pass * combo * 0.96 ** sample.misses;
};

/**
 * @function accuracyShown
 * @param accuracy {number} 0 to 1
 * @returns {number} 0 to 1: 90% or lower is 0, 99% or higher is 1
 */
export const accuracyShown = (accuracy: number): number =>
  Math.min(1, Math.max(0, (accuracy - 0.9) / 0.09));

/**
 * @function performance
 * @param sample {Sample} a score
 * @param skill {Skill} a skill
 * @param options {ExecutionOptions} how to judge misses
 * @returns {number} 0 to 1: how well the score played the skill. Precision also weighs
 *          accuracy (half), since small circles at high OD are about hitting them well
 */
export const performance = (
  sample: Sample,
  skill: Skill,
  options: ExecutionOptions = {},
): number => {
  const clean = execution(sample, options);
  return skill === "precision" ? clean * (0.5 + 0.5 * accuracyShown(sample.accuracy)) : clean;
};

/**
 * @function shown
 * @param sample {Sample} a score (its shape, when present, feeds alt and tech)
 * @param options {ExecutionOptions} how to judge misses
 * @returns {SkillValues} how much of each skill the score shows
 */
export const shown = (sample: Sample, options: ExecutionOptions = {}): SkillValues => {
  const asked = demand(sample.map, sample.mods, sample.shape);
  const out = {} as SkillValues;
  for (const skill of SKILLS) out[skill] = asked[skill] * performance(sample, skill, options);
  return out;
};
