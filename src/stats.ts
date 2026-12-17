/**
 * @file src/stats.ts
 * @desc Robust statistics for ratings: quartiles, Tukey fences that drop pop-off scores and
 *       bad-day scores, and a recency-weighted typical value over what is left, so a rating
 *       follows a player's usual level, not their single best or worst score.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

/** A value with a weight (recency). */
export type Weighted = { value: number; weight: number };

/** A typical value, the values it kept and dropped, and how spread out they are. */
export type Typical = { value: number; kept: number; outliers: number; spread: number };

/** How far past the quartiles a value is an outlier, in interquartile ranges (Tukey's k). */
const FENCE = 1.5;

/**
 * @function quantile
 * @param sorted {readonly number[]} values, ascending
 * @param q {number} 0 to 1
 * @returns {number} the q-quantile, linearly interpolated; 0 for no values
 */
export const quantile = (sorted: readonly number[], q: number): number => {
  if (sorted.length === 0) return 0;
  const at = (sorted.length - 1) * Math.min(1, Math.max(0, q));
  const lo = Math.floor(at);
  const low = sorted[lo] ?? 0;
  const high = sorted[Math.min(lo + 1, sorted.length - 1)] ?? low;
  return low + (high - low) * (at - lo);
};

/**
 * @function typical
 * @param items {readonly Weighted[]} values with recency weights
 * @param top {number} how many of the best inliers to average
 * @returns {Typical} the weighted mean of the best `top` values inside the Tukey fences, the
 *          count kept and dropped, and spread (interquartile range over the median, 0 when
 *          fewer than 4 values)
 */
export const typical = (items: readonly Weighted[], top: number): Typical => {
  const sorted = items.map((i) => i.value).sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const fenced = sorted.length >= 4;
  const inside = (v: number): boolean =>
    !fenced || (v >= q1 - FENCE * iqr && v <= q3 + FENCE * iqr);
  const kept = items.filter((i) => inside(i.value));
  const best = [...kept].sort((a, b) => b.value - a.value).slice(0, top);
  const weights = best.reduce((n, i) => n + i.weight, 0);
  const median = quantile(sorted, 0.5);
  return {
    value: weights > 0 ? best.reduce((n, i) => n + i.value * i.weight, 0) / weights : 0,
    kept: kept.length,
    outliers: items.length - kept.length,
    spread: fenced && median > 0 ? iqr / median : 0,
  };
};
