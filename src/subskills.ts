/**
 * @file src/subskills.ts
 * @desc Sub-skills: each skill split by what a map is about (jumps or flow for aim, bursts or
 *       streams for tapping, and so on). A map is evidence for a sub-skill only when its focus
 *       on it reaches FOCUS_MIN, and then it counts at its parent's full demand. So a sub-skill
 *       read is "the hardest maps of this kind the player handles", on the parent's scale, and
 *       a streamer's jump read comes from jump maps only instead of echoing their overall level.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { baseDemand, FOCUS_MIN, subFocus } from "./focus.js";
import type { MapDemand, Sample } from "./sample.js";
import { skillIndex } from "./scale.js";
import type { MapShape } from "./shape.js";
import { performance } from "./skills.js";
import { typical } from "./stats.js";
import { parentOf, SKILLS, SUB_SKILL_IDS, type SubSkill } from "./taxonomy.js";
import type { SkillDriver } from "./trend.js";

/**
 * @function subDemand
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape | undefined} its shape
 * @param mods {readonly string[]} the mods, for HD
 * @returns {Record<SubSkill, number>} per sub-skill the parent's demand when the map's focus
 *          on it reaches FOCUS_MIN, else 0
 */
export const subDemand = (
  map: MapDemand,
  shape: MapShape | undefined,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const base = baseDemand(map, mods);
  const focus = subFocus(map, shape, mods);
  const out = {} as Record<SubSkill, number>;
  for (const id of SUB_SKILL_IDS) out[id] = focus[id] >= FOCUS_MIN ? base[parentOf(id)] : 0;
  return out;
};

/**
 * @function subShares
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape | undefined} its shape
 * @param mods {readonly string[]} the mods
 * @returns {Record<SubSkill, number>} each sub-skill's share of its skill's focus (summing to
 *          1 per skill, or all 0 when the map has no focus on that skill)
 */
export const subShares = (
  map: MapDemand,
  shape: MapShape | undefined,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const focus = subFocus(map, shape, mods);
  const out = {} as Record<SubSkill, number>;
  for (const skill of SKILLS) {
    const ids = SUB_SKILL_IDS.filter((id) => parentOf(id) === skill);
    const sum = ids.reduce((n, id) => n + focus[id], 0);
    for (const id of ids) out[id] = sum > 0 ? focus[id] / sum : 0;
  }
  return out;
};

/** One sub-skill's read. index is null with fewer than MIN_SUB_SAMPLES samples or no stars. */
export type SubSkillRead = {
  rating: number;
  index: number | null;
  samples: number;
  drivers: SkillDriver[];
};

/** Samples a sub-skill needs before it gets an index. */
export const MIN_SUB_SAMPLES = 3;

const DAY = 86_400_000;
const HALF_LIFE = 365;
const TOP = 20;
const DRIVERS = 8;

/**
 * @function buildSubSkills
 * @param samples {readonly Sample[]} the player's scores; sub-skills read from map shape
 *        (jumps, streams, alt, tech and the like) only use samples that carry one
 * @param stars {number | null} the stars to index against (the profile's usualStars)
 * @param options {{ now: Date }} the time recency is measured from
 * @returns {Record<SubSkill, SubSkillRead>} every sub-skill's rating, index, samples and top
 *          drivers
 */
export const buildSubSkills = (
  samples: readonly Sample[],
  stars: number | null,
  options: { now: Date },
): Record<SubSkill, SubSkillRead> => {
  const now = options.now.getTime();
  const read = [...new Map(samples.map((s) => [s.scoreId, s])).values()].map((s) => {
    const age = Math.max(0, (now - Date.parse(s.playedAt)) / DAY);
    return {
      s,
      asked: subDemand(s.map, s.shape, s.mods),
      weight: Number.isFinite(age) ? 0.5 ** (age / HALF_LIFE) : 0,
    };
  });
  const out = {} as Record<SubSkill, SubSkillRead>;
  for (const id of SUB_SKILL_IDS) {
    const parent = parentOf(id);
    const drivers: SkillDriver[] = read
      .map((x) => ({
        scoreId: x.s.scoreId,
        beatmapId: x.s.beatmapId,
        mods: [...x.s.mods],
        value: x.asked[id] * performance(x.s, parent),
        weight: x.weight,
      }))
      .filter((d) => d.value > 0);
    const rating = typical(drivers, TOP).value;
    out[id] = {
      rating,
      index:
        stars === null || drivers.length < MIN_SUB_SAMPLES
          ? null
          : skillIndex(rating, parent, stars),
      samples: drivers.length,
      drivers: drivers.sort((a, b) => b.value - a.value || a.scoreId - b.scoreId).slice(0, DRIVERS),
    };
  }
  return out;
};
