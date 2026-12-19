/**
 * @file src/fit.ts
 * @desc How a player fits a map or a mappool: per skill the ratio of what the map asks for to
 *       the player's rating, the bottleneck (the skill asked for most beyond the rating) and a
 *       verdict. A practice list picks the stretch maps, grouped by bottleneck, so practice
 *       targets the skill that limits the player.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import type { Profile } from "./profile.js";
import type { MapDemand } from "./sample.js";
import type { MapShape } from "./shape.js";
import { demand, SKILLS, type Skill } from "./skills.js";

/** How a map sits against a player, from easy to out of reach. */
export const VERDICTS = ["comfortable", "playable", "stretch", "over", "unknown"] as const;

/** One of VERDICTS. */
export type Verdict = (typeof VERDICTS)[number];

/** A map to fit: a caller's key (a pool slot, a beatmap id), the map after mods, its mods and
 * its shape (without one the map asks for no alt or tech). */
export type FitInput<K extends string = string> = {
  key: K;
  map: MapDemand;
  mods?: string[];
  shape?: MapShape;
};

/** How one map fits. */
export type MapFit<K extends string = string> = {
  key: K;
  ratios: Partial<Record<Skill, number>>;
  bottleneck: Skill | null;
  load: number;
  verdict: Verdict;
};

/** Ratios closer than this are a tie; the earlier skill in SKILLS stays the bottleneck. */
const TIE = 1e-9;

/** Ratios below this are left out: the map barely asks for that skill. */
const MIN_DEMAND_SHARE = 0.25;

const verdictOf = (load: number): Verdict => {
  if (!Number.isFinite(load)) return "unknown";
  if (load <= 0.95) return "comfortable";
  if (load <= 1.05) return "playable";
  if (load <= 1.15) return "stretch";
  return "over";
};

/**
 * @function fitMap
 * @param profile {Profile} the player
 * @param input {FitInput} the map
 * @returns {MapFit} per-skill ratios (demand over rating), the bottleneck and a verdict.
 *          A skill the map asks for that the player has no rating in makes it "unknown".
 */
export const fitMap = <K extends string>(profile: Profile, input: FitInput<K>): MapFit<K> => {
  const asked = demand(input.map, input.mods ?? [], input.shape);
  const ratios: Partial<Record<Skill, number>> = {};
  let bottleneck: Skill | null = null;
  let load = 0;
  for (const skill of SKILLS) {
    const rating = profile.skills[skill].rating;
    const peakShare =
      profile.skills[skill].peak > 0 ? asked[skill] / profile.skills[skill].peak : 1;
    if (asked[skill] <= 0 || peakShare < MIN_DEMAND_SHARE) continue;
    const ratio = rating > 0 ? asked[skill] / rating : Number.POSITIVE_INFINITY;
    ratios[skill] = ratio;
    if (ratio > load + TIE) {
      load = ratio;
      bottleneck = skill;
    }
  }
  return { key: input.key, ratios, bottleneck, load, verdict: verdictOf(load) };
};

/**
 * @function fitPool
 * @param profile {Profile} the player
 * @param inputs {readonly FitInput[]} the maps
 * @returns {MapFit[]} every map's fit, most comfortable first
 */
export const fitPool = <K extends string>(
  profile: Profile,
  inputs: readonly FitInput<K>[],
): MapFit<K>[] => inputs.map((i) => fitMap(profile, i)).sort((a, b) => a.load - b.load);

/** Maps to practise, grouped by the skill that limits the player on them. */
export type PracticePlan<K extends string = string> = Partial<Record<Skill, MapFit<K>[]>>;

/**
 * @function practicePlan
 * @param profile {Profile} the player
 * @param inputs {readonly FitInput[]} candidate maps
 * @returns {PracticePlan} the "playable" and "stretch" maps by bottleneck, hardest last
 */
export const practicePlan = <K extends string>(
  profile: Profile,
  inputs: readonly FitInput<K>[],
): PracticePlan<K> => {
  const plan: PracticePlan<K> = {};
  for (const fit of fitPool(profile, inputs)) {
    if (fit.bottleneck === null || (fit.verdict !== "playable" && fit.verdict !== "stretch"))
      continue;
    const list = plan[fit.bottleneck] ?? [];
    list.push(fit);
    plan[fit.bottleneck] = list;
  }
  return plan;
};
