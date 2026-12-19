/**
 * @file src/trend.ts
 * @desc One skill in detail: the scores that drive its rating and how it moved month by month.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import type { Sample } from "./sample.js";
import { type Skill, shown } from "./skills.js";

/** A score behind a skill rating: what it shows and its recency weight (0 to 1). */
export type SkillDriver = {
  scoreId: number;
  beatmapId: number;
  mods: string[];
  value: number;
  weight: number;
};

/** One month of a skill: YYYY-MM (UTC), the top average and how many scores showed it. */
export type SkillTrendPoint = { month: string; value: number; samples: number };

const DAY = 86_400_000;
/** Scores a month's value averages. */
const MONTH_TOP = 5;

const MONTH = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC",
  year: "numeric",
  month: "2-digit",
});

const unique = (samples: readonly Sample[]): Sample[] => [
  ...new Map(samples.map((s) => [s.scoreId, s])).values(),
];

/**
 * @function skillDrivers
 * @param samples {readonly Sample[]} the player's scores; duplicates by scoreId count once
 * @param skill {Skill} the skill
 * @param options {{ now: Date; top?: number; halfLifeDays?: number }} top defaults to 8,
 *        halfLifeDays to 365 (as buildProfile)
 * @returns {SkillDriver[]} the scores showing the most of the skill, highest first, ties by
 *          scoreId
 */
export const skillDrivers = (
  samples: readonly Sample[],
  skill: Skill,
  options: { now: Date; top?: number; halfLifeDays?: number },
): SkillDriver[] => {
  const halfLife = options.halfLifeDays ?? 365;
  const now = options.now.getTime();
  return unique(samples)
    .map((s) => {
      const age = Math.max(0, (now - Date.parse(s.playedAt)) / DAY);
      return {
        scoreId: s.scoreId,
        beatmapId: s.beatmapId,
        mods: [...s.mods],
        value: shown(s)[skill],
        weight: Number.isFinite(age) ? 0.5 ** (age / halfLife) : 0,
      };
    })
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value || a.scoreId - b.scoreId)
    .slice(0, Math.max(0, options.top ?? 8));
};

/**
 * @function skillTrend
 * @param samples {readonly Sample[]} the player's scores
 * @param skill {Skill} the skill
 * @returns {SkillTrendPoint[]} per month with scores, the mean of its best 5 values, oldest
 *          first; months without scores are left out
 */
export const skillTrend = (samples: readonly Sample[], skill: Skill): SkillTrendPoint[] => {
  const months = new Map<string, number[]>();
  for (const s of unique(samples)) {
    if (!Number.isFinite(Date.parse(s.playedAt))) continue;
    const value = shown(s)[skill];
    if (value <= 0) continue;
    const month = MONTH.format(Date.parse(s.playedAt)).slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), value]);
  }
  return [...months]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([month, values]) => {
      const best = values.sort((a, b) => b - a).slice(0, MONTH_TOP);
      return {
        month,
        value: best.reduce((n, v) => n + v, 0) / best.length,
        samples: values.length,
      };
    });
};
