/**
 * @file src/subskills.ts
 * @desc Sub-skills: each skill split by what a map's shape asks for (jumps or flow for aim,
 *       bursts or streams for speed, and so on). A sub-skill read is the parent's read limited
 *       to its demand, and its index sits on the parent's scale. Heuristic, like the skills.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { hasHidden, type MapDemand, type Sample } from "./sample.js";
import { skillIndex } from "./scale.js";
import type { MapShape } from "./shape.js";
import { accuracyShown, demand, execution, SKILLS, type Skill } from "./skills.js";
import { typical } from "./stats.js";
import type { SkillDriver } from "./trend.js";

/** The sub-skills of each skill. */
export const SUB_SKILLS = {
  aim: ["jumps", "flow", "sliders"],
  speed: ["bursts", "streams", "deathstreams"],
  stamina: ["sustained"],
  accuracy: ["od", "rhythm"],
  reading: ["lowAr", "highAr", "hidden"],
  precision: ["smallCs", "sharpAngles"],
} as const satisfies Record<Skill, readonly string[]>;

/** A sub-skill id, "<skill>.<sub>", like "aim.jumps". */
export type SubSkill = { [S in Skill]: `${S}.${(typeof SUB_SKILLS)[S][number]}` }[Skill];

/** Every sub-skill id, grouped by skill in SKILLS order. */
export const SUB_SKILL_IDS: readonly SubSkill[] = SKILLS.flatMap((skill) =>
  SUB_SKILLS[skill].map((sub) => `${skill}.${sub}` as SubSkill),
);

/**
 * @function parentOf
 * @param sub {SubSkill} a sub-skill id
 * @returns {Skill} the skill it belongs to
 */
export const parentOf = (sub: SubSkill): Skill => sub.split(".")[0] as Skill;

const w = (share: number, ref: number): number => Math.min(1.5, Math.max(0, share / ref));

/**
 * @function subDemand
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape} its shape
 * @param mods {readonly string[]} the mods, for HD
 * @returns {Record<SubSkill, number>} how much of each sub-skill the map asks for
 */
export const subDemand = (
  map: MapDemand,
  shape: MapShape,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const d = demand(map, mods);
  return {
    "aim.jumps": d.aim * w(shape.jumpShare, 0.35),
    "aim.flow": d.aim * w(shape.flowShare, 0.35),
    "aim.sliders": d.aim * w(shape.sliderShare, 0.4) * (1.5 - map.sliderFactor),
    "speed.bursts": d.speed * w(shape.burstShare, 0.25),
    "speed.streams": d.speed * w(shape.streamShare, 0.25),
    "speed.deathstreams": d.speed * w(shape.deathShare, 0.15),
    "stamina.sustained": d.stamina,
    "accuracy.od": d.accuracy,
    "accuracy.rhythm": d.accuracy * (0.5 + w(shape.rhythmChange, 0.3) / 1.5),
    "reading.lowAr": map.ar < 9 ? d.reading : 0,
    "reading.highAr": map.ar >= 10 ? d.reading : 0,
    "reading.hidden": hasHidden(mods) ? d.reading : 0,
    "precision.smallCs": map.cs >= 5 ? d.precision : 0,
    "precision.sharpAngles": d.precision * w(shape.sharpShare, 0.25),
  };
};

/**
 * @function subShares
 * @param map {MapDemand} a map after mods
 * @param shape {MapShape} its shape
 * @param mods {readonly string[]} the mods
 * @returns {Record<SubSkill, number>} each sub-skill's share of its skill's sub-skills (summing
 *          to 1 per skill, or all 0 when that skill's sub-skills are all 0)
 */
export const subShares = (
  map: MapDemand,
  shape: MapShape,
  mods: readonly string[] = [],
): Record<SubSkill, number> => {
  const raw = subDemand(map, shape, mods);
  const out = {} as Record<SubSkill, number>;
  for (const skill of SKILLS) {
    const ids = SUB_SKILL_IDS.filter((id) => parentOf(id) === skill);
    const sum = ids.reduce((n, id) => n + raw[id], 0);
    for (const id of ids) out[id] = sum > 0 ? raw[id] / sum : 0;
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
 * @param samples {readonly Sample[]} the player's scores; ones without a shape are skipped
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
  const shaped = [...new Map(samples.map((s) => [s.scoreId, s])).values()].flatMap((s) => {
    if (!s.shape) return [];
    const age = Math.max(0, (now - Date.parse(s.playedAt)) / DAY);
    const asked = subDemand(s.map, s.shape, s.mods);
    const clean = execution(s);
    const acc = accuracyShown(s.accuracy) * (s.passed ? 1 : 0);
    return [{ s, asked, clean, acc, weight: Number.isFinite(age) ? 0.5 ** (age / HALF_LIFE) : 0 }];
  });
  const out = {} as Record<SubSkill, SubSkillRead>;
  for (const id of SUB_SKILL_IDS) {
    const parent = parentOf(id);
    const drivers: SkillDriver[] = shaped
      .map((x) => ({
        scoreId: x.s.scoreId,
        beatmapId: x.s.beatmapId,
        mods: [...x.s.mods],
        value: x.asked[id] * (parent === "accuracy" ? x.acc : x.clean),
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
