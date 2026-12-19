/**
 * @file src/scale.ts
 * @desc Each skill has its own unit (OD for accuracy, AR for reading, star parts for aim),
 *       so they can't be compared head on. This puts a skill value next to what a typical map
 *       of the same star rating asks for, giving a unitless "how much of this skill for its
 *       level". Used to classify maps, find a team's weak skills, and as the skill index: a
 *       0 to 100 number per skill where 50 means a player handles what maps at their usual
 *       star rating ask for. Heuristic.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import type { Profile } from "./profile.js";
import type { Bucket } from "./sample.js";
import { SKILLS, type Skill, type SkillValues } from "./skills.js";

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

/** The index of a skill that matches what maps at the player's usual stars ask for. */
export const INDEX_MID = 50;

/** Buckets that set a player's usual stars, in tie-break order. */
const USUAL_BUCKETS: readonly Bucket[] = ["NM", "HD", "HR", "HDHR", "DT"];

/**
 * @function usualStars
 * @param profile {Profile} a profile
 * @returns {number | null} the stars of the bucket with the most samples among NM, HD, HR,
 *          HDHR and DT (ties go to the first in that order); null when none was played
 */
export const usualStars = (profile: Profile): number | null => {
  let best: { count: number; stars: number } | null = null;
  for (const bucket of USUAL_BUCKETS) {
    const read = profile.buckets[bucket];
    if (read && read.count > 0 && (!best || read.count > best.count)) best = read;
  }
  return best ? best.stars : null;
};

/**
 * @function skillIndex
 * @param rating {number} a skill rating, in that skill's unit
 * @param skill {Skill} the skill
 * @param stars {number} the star rating to measure against
 * @returns {number} 0 to 100, whole: 50 matches what maps at those stars ask, 100 is twice that
 */
export const skillIndex = (rating: number, skill: Skill, stars: number): number => {
  if (!(rating > 0)) return 0;
  return Math.round(clamp((INDEX_MID * rating) / expectedAt(stars)[skill], 0, 100));
};

/** Per skill its index and confidence (null when there is no read), at a star rating. */
export type SkillIndex = {
  stars: number;
  skills: Record<Skill, { index: number; confidence: number } | null>;
};

/**
 * @function profileIndexAt
 * @param profile {Profile} a profile
 * @param stars {number} the star rating to measure against, for comparing players on one scale
 * @returns {SkillIndex} each skill's index; a skill is null when its rating or confidence is 0.
 *          Stamina is measured at the lower of stars and its own long maps' stars
 */
export const profileIndexAt = (profile: Profile, stars: number): SkillIndex => {
  const skills = {} as SkillIndex["skills"];
  for (const skill of SKILLS) {
    const read = profile.skills[skill];
    // Stamina only reads long maps, so it is measured at their stars when those are lower:
    // a player who farms short DT maps is not held to DT stars on stamina.
    const at = skill === "stamina" && read.stars > 0 ? Math.min(stars, read.stars) : stars;
    skills[skill] =
      read.rating > 0 && read.confidence > 0
        ? { index: skillIndex(read.rating, skill, at), confidence: read.confidence }
        : null;
  }
  return { stars, skills };
};

/**
 * @function profileIndex
 * @param profile {Profile} a profile
 * @returns {SkillIndex | null} the index at the player's usualStars; null when they have none
 */
export const profileIndex = (profile: Profile): SkillIndex | null => {
  const stars = usualStars(profile);
  return stars === null ? null : profileIndexAt(profile, stars);
};

/**
 * @function weakestSkill
 * @param index {SkillIndex} a skill index
 * @param minConfidence {number} 0 to 1, the least confidence a skill needs to count
 * @returns {Skill | null} the lowest index among confident skills (ties in SKILLS order); null
 *          when no skill qualifies
 */
export const weakestSkill = (index: SkillIndex, minConfidence: number): Skill | null => {
  let weakest: { skill: Skill; index: number } | null = null;
  for (const skill of SKILLS) {
    const read = index.skills[skill];
    if (!read || read.confidence < minConfidence) continue;
    if (!weakest || read.index < weakest.index) weakest = { skill, index: read.index };
  }
  return weakest?.skill ?? null;
};
