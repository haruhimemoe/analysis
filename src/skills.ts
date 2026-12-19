/**
 * @file src/skills.ts
 * @desc The skills, how much of each a map asks for (demand), and how much of each a score
 *       shows (shown = demand scaled by how well it was played). Every skill is in its own
 *       unit, so compare a skill only with the same skill: a player's aim with a map's aim.
 *       These are v0 heuristics built on difficulty attributes, not a ground truth.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { hasHidden, type MapDemand, type Sample } from "./sample.js";

/**
 * The skills. aim and speed are star-rating parts. stamina is speed held over many hard
 * notes. accuracy is the OD a player keeps a high accuracy on. reading is approach rate,
 * harder with HD. precision is aim on small circles.
 */
export const SKILLS = ["aim", "speed", "stamina", "accuracy", "reading", "precision"] as const;

/** One of SKILLS. */
export type Skill = (typeof SKILLS)[number];

/** A number per skill. */
export type SkillValues = Record<Skill, number>;

/** Hard notes at which stamina counts in full. */
const STAMINA_NOTES = 800;
/** Play seconds (after the clock rate) a map needs before it asks for stamina. */
export const STAMINA_MIN_SECONDS = 60;

/**
 * @function countsForStamina
 * @param map {MapDemand} a map after mods
 * @returns {boolean} whether the map is long enough to ask for stamina
 */
export const countsForStamina = (map: MapDemand): boolean => map.lengthSec >= STAMINA_MIN_SECONDS;

/** Reading added when HD is on. */
const HIDDEN_READING = 0.75;
/** Circle size at which precision equals aim. */
const PRECISION_CS = 4;

/**
 * @function demand
 * @param map {MapDemand} a map after mods
 * @param mods {readonly string[]} the mods, for HD
 * @returns {SkillValues} how much of each skill the map asks for; stamina is 0 on maps
 *          shorter than STAMINA_MIN_SECONDS
 */
export const demand = (map: MapDemand, mods: readonly string[] = []): SkillValues => ({
  aim: map.aim,
  speed: map.speed,
  stamina: !countsForStamina(map)
    ? 0
    : map.speed * Math.sqrt(Math.min(1, map.speedNoteCount / STAMINA_NOTES)),
  accuracy: Math.max(0, map.od),
  reading: Math.max(0, map.ar) + (hasHidden(mods) ? HIDDEN_READING : 0),
  precision: map.aim * (map.cs / PRECISION_CS),
});

/** How a sample's misses and breaks are judged. */
export type ExecutionOptions = { ignoreChokes?: boolean };

/**
 * @function execution
 * @param sample {Sample} a score
 * @param options {ExecutionOptions} ignoreChokes judges only accuracy and the pass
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
 * @function shown
 * @param sample {Sample} a score
 * @param options {ExecutionOptions} how to judge misses
 * @returns {SkillValues} how much of each skill the score shows
 */
export const shown = (sample: Sample, options: ExecutionOptions = {}): SkillValues => {
  const asked = demand(sample.map, sample.mods);
  const clean = execution(sample, options);
  const acc = accuracyShown(sample.accuracy);
  return {
    aim: asked.aim * clean,
    speed: asked.speed * clean,
    stamina: asked.stamina * clean,
    accuracy: asked.accuracy * acc * (sample.passed ? 1 : 0),
    reading: asked.reading * clean,
    precision: asked.precision * clean,
  };
};
