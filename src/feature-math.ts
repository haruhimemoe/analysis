/**
 * @file src/feature-math.ts
 * @desc Small helpers for the tag features: mean, share, population standard deviation,
 *       percentiles, look-ahead counts, beat length and SV at each time, the main BPM and
 *       stream run lengths. Internal, not exported from the package root.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

import type { TimingPoint } from "./osu-file.js";
import { quantile } from "./stats.js";

/**
 * @function mean
 * @param v {readonly number[]} values
 * @returns {number} their mean; 0 for none
 */
export const mean = (v: readonly number[]): number =>
  v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
/**
 * @function share
 * @param v {readonly boolean[]} flags
 * @returns {number} the share that are true; 0 for none
 */
export const share = (v: readonly boolean[]): number => mean(v.map(Number));
/**
 * @function std
 * @param v {readonly number[]} values
 * @returns {number} their population standard deviation
 */
export const std = (v: readonly number[]): number => {
  const m = mean(v);
  return Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
};
/**
 * @function pct
 * @param v {readonly number[]} values, any order
 * @param q {number} 0 to 100
 * @returns {number} the q-th percentile, linearly interpolated; 0 for none
 */
export const pct = (v: readonly number[], q: number): number =>
  quantile(
    [...v].sort((a, b) => a - b),
    q / 100,
  );
/**
 * @function ahead
 * @param t {readonly number[]} times, ascending
 * @param by {number} how far ahead, ms
 * @returns {number[]} per time, how many times fall before it plus `by`, minus its index
 */
export const ahead = (t: readonly number[], by: number): number[] => {
  let j = 0;
  return t.map((ti, i) => {
    while (j < t.length && (t[j] ?? 0) < ti + by) j++;
    return j - i;
  });
};

/**
 * @function timingAt
 * @param tps {readonly TimingPoint[]} timing points, sorted
 * @param times {readonly number[]} times, ascending
 * @returns {[number, number][]} beat length and SV multiplier at each time
 */
export const timingAt = (
  tps: readonly TimingPoint[],
  times: readonly number[],
): [number, number][] => {
  let beat = 500;
  let sv = 1;
  let k = 0;
  return times.map((t) => {
    while (k < tps.length && (tps[k]?.time ?? 0) <= t + 1) {
      const p = tps[k] as TimingPoint;
      if (p.uninherited && p.beatLength > 0) [beat, sv] = [p.beatLength, 1];
      else if (!p.uninherited && p.beatLength < 0)
        sv = Math.min(10, Math.max(0.1, -100 / p.beatLength));
      k++;
    }
    return [beat, sv];
  });
};

/**
 * @function mainBpm
 * @param tps {readonly TimingPoint[]} timing points, sorted
 * @param start {number} first object time
 * @param end {number} last object time
 * @returns {number} the BPM of the red line held for the most play time; 0 for none
 */
export const mainBpm = (tps: readonly TimingPoint[], start: number, end: number): number => {
  const red = tps.filter((p) => p.uninherited && p.beatLength > 0);
  const held = new Map<number, number>();
  red.forEach((p, i) => {
    const from = Math.max(start, p.time);
    const to = Math.min(end, red[i + 1]?.time ?? end);
    const bpm = Math.round(60000 / p.beatLength);
    held.set(bpm, (held.get(bpm) ?? 0) + Math.max(0, to - from));
  });
  let best = 0;
  let most = -1;
  for (const [bpm, ms] of held) if (ms > most) [best, most] = [bpm, ms];
  return best;
};

/**
 * @function runsOf
 * @param st {readonly boolean[]} per gap, whether it is a stream gap
 * @returns {number[]} the note count of each run of stream gaps
 */
export const runsOf = (st: readonly boolean[]): number[] => {
  const runs: number[] = [];
  let cur = 0;
  for (const s of st) {
    if (s) cur++;
    else if (cur) {
      runs.push(cur + 1);
      cur = 0;
    }
  }
  if (cur) runs.push(cur + 1);
  return runs;
};
