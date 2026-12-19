/**
 * @file src/profile.ts
 * @desc A player's skill profile from their scores: per skill a rating (the recency-weighted
 *       mean of their best typical scores, with pop-offs and bad days fenced out as outliers),
 *       the peak, the spread (consistency), the outliers dropped and a confidence; per mod
 *       bucket what they play and how well. Pinned scores count as much as best ones, so a
 *       player who doesn't farm pp can show their level.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { type Adjustments, type Claim, judge } from "./adjust.js";
import { fail, ok, type Result } from "./result.js";
import { BUCKETS, type Bucket, bucketOf, type Sample } from "./sample.js";
import { SKILLS, type Skill, shown } from "./skills.js";
import { typical, type Weighted } from "./stats.js";

/** One skill's read. */
export type SkillRead = {
  rating: number;
  peak: number;
  spread: number;
  outliers: number;
  confidence: number;
  samples: number;
  /** Mean star rating of the top scores behind the rating (0 with none). */
  stars: number;
  claim: Claim | null;
};

/** One mod bucket's read: how much is played there and how hard. */
export type BucketRead = { count: number; stars: number; accuracy: number; lastPlayed: string };

/** A player's skill profile. */
export type Profile = {
  skills: Record<Skill, SkillRead>;
  buckets: Partial<Record<Bucket, BucketRead>>;
  used: number;
  excluded: number;
};

/** Options for buildProfile. */
export type ProfileOptions = {
  now: Date;
  adjustments?: Adjustments;
  halfLifeDays?: number;
  top?: number;
};

const DAY = 86_400_000;
const topAverage = (items: Weighted[], top: number): number => typical(items, top).value;

const bucketReads = (samples: Sample[], top: number): Partial<Record<Bucket, BucketRead>> => {
  const out: Partial<Record<Bucket, BucketRead>> = {};
  for (const bucket of BUCKETS) {
    const here = samples.filter((s) => bucketOf(s.mods) === bucket);
    if (here.length === 0) continue;
    const passed = here.filter((s) => s.passed);
    out[bucket] = {
      count: here.length,
      stars: topAverage(
        passed.map((s) => ({ value: s.map.stars, weight: 1 })),
        top,
      ),
      accuracy: topAverage(
        passed.map((s) => ({ value: s.accuracy, weight: 1 })),
        top,
      ),
      lastPlayed:
        here.map((s) => s.playedAt).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? "",
    };
  }
  return out;
};

/**
 * @function buildProfile
 * @param samples {readonly Sample[]} the player's scores; duplicates by scoreId count once
 * @param options {ProfileOptions} now; adjustments; halfLifeDays (default 365), the age at
 *        which a score counts half; top (default 20), how many scores a rating averages
 * @returns {Result<Profile>} the profile, or "empty" when no sample is left to use
 */
export const buildProfile = (
  samples: readonly Sample[],
  options: ProfileOptions,
): Result<Profile> => {
  const halfLife = options.halfLifeDays ?? 365;
  const top = options.top ?? 20;
  if (!(halfLife > 0) || !(top >= 1))
    return fail("bad-input", "halfLifeDays and top must be positive");
  const unique = [...new Map(samples.map((s) => [s.scoreId, s])).values()];
  const judged = judge(unique, options.adjustments);
  const kept = judged.filter((j) => !j.excluded);
  if (kept.length === 0) return fail("empty", "no samples left after adjustments");
  const now = options.now.getTime();
  const weighed = kept.map((j) => {
    const age = Math.max(0, (now - Date.parse(j.sample.playedAt)) / DAY);
    return {
      values: shown(j.sample, { ignoreChokes: j.ignoreChokes }),
      stars: j.sample.map.stars,
      weight: Number.isFinite(age) ? 0.5 ** (age / halfLife) : 0,
    };
  });
  const claims = options.adjustments?.claims ?? {};
  const skills = {} as Record<Skill, SkillRead>;
  for (const skill of SKILLS) {
    const items = weighed
      .map((w) => ({ value: w.values[skill], weight: w.weight, stars: w.stars }))
      .filter((i) => i.value > 0);
    const recent = items.reduce((n, i) => n + i.weight, 0);
    const read = typical(items, top);
    const best = [...items].sort((a, b) => b.value - a.value).slice(0, top);
    skills[skill] = {
      rating: read.value,
      peak: Math.max(0, ...items.map((i) => i.value)),
      spread: read.spread,
      outliers: read.outliers,
      confidence: Math.min(1, recent / top),
      samples: items.length,
      stars: best.length ? best.reduce((n, i) => n + i.stars, 0) / best.length : 0,
      claim: claims[skill] ?? null,
    };
  }
  return ok({
    skills,
    buckets: bucketReads(
      kept.map((j) => j.sample),
      top,
    ),
    used: kept.length,
    excluded: judged.length - kept.length,
  });
};
