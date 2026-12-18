/**
 * @file src/scale.ts
 * @desc Each skill has its own unit (OD for accuracy, AR for reading, star parts for aim),
 *       so they can't be compared head on. This puts a skill value next to what a typical map
 *       of the same star rating asks for, giving a unitless "how much of this skill for its
 *       level". Internal: used to classify maps and to find a team's weak skills. Heuristic.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import type { Skill, SkillValues } from "./skills.js";

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * @function expectedAt
 * @param stars {number} a star rating
 * @returns {SkillValues} what a balanced map of that star rating asks for, per skill
 */
export const expectedAt = (stars: number): SkillValues => {
  const part = Math.max(0.1, stars * 0.52);
  return {
    aim: part,
    speed: part,
    stamina: part * 0.8,
    accuracy: clamp(5 + stars * 0.65, 1, 11),
    reading: clamp(6.5 + stars * 0.5, 1, 11),
    precision: part,
  };
};

/**
 * @function relative
 * @param values {SkillValues} demand or ratings
 * @param stars {number} the level to compare against
 * @returns {Record<Skill, number>} each value over the expected value at that level (1 = typical)
 */
export const relative = (values: SkillValues, stars: number): Record<Skill, number> => {
  const expected = expectedAt(stars);
  const out = {} as Record<Skill, number>;
  for (const skill of Object.keys(values) as Skill[]) out[skill] = values[skill] / expected[skill];
  return out;
};
