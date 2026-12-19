/**
 * @file src/adjust.ts
 * @desc What a player tells the analysis about their own scores: sessions that don't count
 *       (off days), single scores to drop, buckets whose chokes don't count (farm maps
 *       played without trying) and how they rate their own skills. Self-ratings never change
 *       the numbers; a profile reports them next to what the scores show.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { z } from "zod";
import { BUCKETS, bucketOf, type Sample } from "./sample.js";
import { SKILLS } from "./skills.js";

/** How a player rates one of their skills. */
export const CLAIMS = ["weak", "average", "strong"] as const;

/** One of CLAIMS. */
export type Claim = (typeof CLAIMS)[number];

/** A time range, inclusive, in ISO 8601. */
export const RangeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  reason: z.string().max(200).optional(),
});

/** A player's notes on their own scores. Every field is optional. */
export const AdjustmentsSchema = z.object({
  excludeRanges: z.array(RangeSchema).optional(),
  excludeScores: z.array(z.number().int().positive()).optional(),
  ignoreChokes: z.array(z.enum(BUCKETS)).optional(),
  claims: z.partialRecord(z.enum(SKILLS), z.enum(CLAIMS)).optional(),
});

/** A player's notes on their own scores. */
export type Adjustments = z.infer<typeof AdjustmentsSchema>;

/** A sample with the decisions adjustments made about it. */
export type Judged = { sample: Sample; excluded: boolean; ignoreChokes: boolean };

const time = (iso: string): number => Date.parse(iso);

/**
 * @function judge
 * @param samples {readonly Sample[]} scores
 * @param adjustments {Adjustments} the player's notes
 * @returns {Judged[]} each sample, marked excluded or with chokes ignored. Samples with an
 *          unreadable date are never excluded by a range.
 */
export const judge = (samples: readonly Sample[], adjustments: Adjustments = {}): Judged[] => {
  const scores = new Set(adjustments.excludeScores ?? []);
  const ranges = (adjustments.excludeRanges ?? []).map((r) => [time(r.from), time(r.to)]);
  const chokes = new Set(adjustments.ignoreChokes ?? []);
  return samples.map((sample) => {
    const at = time(sample.playedAt);
    const inRange = ranges.some(([from = Number.NaN, to = Number.NaN]) => at >= from && at <= to);
    return {
      sample,
      excluded: scores.has(sample.scoreId) || inRange,
      ignoreChokes: chokes.has(bucketOf(sample.mods)),
    };
  });
};
