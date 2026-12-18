/**
 * @file src/compare.ts
 * @desc Two players side by side: per skill rating, per mod bucket (stars times accuracy, only
 *       buckets both play) and, given a pool, per map (1 / load, so higher is better).
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { type FitInput, fitMap } from "./fit.js";
import type { Profile } from "./profile.js";
import { BUCKETS, type Bucket } from "./sample.js";
import { SKILLS, type Skill } from "./skills.js";

/** Two values and who is ahead; "even" when the gap is under EVEN of the larger. */
export type Edge = { a: number; b: number; diff: number; favours: "a" | "b" | "even" };

/** A comparison of two players. */
export type Comparison = {
  skills: Record<Skill, Edge>;
  buckets: Partial<Record<Bucket, Edge>>;
  maps?: { key: string; edge: Edge }[];
};

/** A gap smaller than this share of the larger value is even. */
export const EVEN = 0.03;

/** Smallest load used, so 1 / load stays finite. */
const MIN_LOAD = 0.01;

/**
 * @function edgeOf
 * @param a {number} player a's value (higher is better)
 * @param b {number} player b's value
 * @returns {Edge} the gap and who it favours
 */
export const edgeOf = (a: number, b: number): Edge => {
  const diff = a - b;
  const max = Math.max(Math.abs(a), Math.abs(b));
  const even = max === 0 || Math.abs(diff) / max < EVEN;
  return { a, b, diff, favours: even ? "even" : diff > 0 ? "a" : "b" };
};

const ease = (load: number): number => (Number.isFinite(load) ? 1 / Math.max(MIN_LOAD, load) : 0);

/**
 * @function compareProfiles
 * @param a {Profile} player a
 * @param b {Profile} player b
 * @param pool {readonly FitInput[]} optional maps to compare on
 * @returns {Comparison} skills, shared buckets and, with a pool, maps in pool order
 */
export const compareProfiles = (a: Profile, b: Profile, pool?: readonly FitInput[]): Comparison => {
  const skills = {} as Record<Skill, Edge>;
  for (const skill of SKILLS)
    skills[skill] = edgeOf(a.skills[skill].rating, b.skills[skill].rating);
  const buckets: Partial<Record<Bucket, Edge>> = {};
  for (const bucket of BUCKETS) {
    const x = a.buckets[bucket];
    const y = b.buckets[bucket];
    if (x && y) buckets[bucket] = edgeOf(x.stars * x.accuracy, y.stars * y.accuracy);
  }
  if (!pool) return { skills, buckets };
  const maps = pool.map((input) => ({
    key: input.key,
    edge: edgeOf(ease(fitMap(a, input).load), ease(fitMap(b, input).load)),
  }));
  return { skills, buckets, maps };
};
