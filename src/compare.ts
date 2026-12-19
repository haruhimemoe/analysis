/**
 * @file src/compare.ts
 * @desc Two players side by side: per skill rating, per mod bucket (stars times accuracy, only
 *       buckets both play) and, given a pool, per map (1 / load, so higher is better). Also
 *       how alike two players are: each player's indexes minus their own mean (their shape,
 *       what they are good at for their level), compared so a 9* and a 6* player with the same
 *       strengths match and two players at one level with opposite strengths don't.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import { type FitInput, fitMap } from "./fit.js";
import type { Profile } from "./profile.js";
import { BUCKETS, type Bucket } from "./sample.js";
import type { SkillIndex } from "./scale.js";
import type { SubSkillRead } from "./subskills.js";
import { SKILLS, type Skill, type SubSkill } from "./taxonomy.js";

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

/** Index values by key; null or missing means no read. */
export type IndexValues<K extends string = string> = Partial<Record<K, number | null>>;

/**
 * How alike two shapes are. distance is the root mean square gap between the two centred
 * shapes, in index points; correlation is Pearson's r over the shared keys (null when either
 * shape is flat). Both are null with fewer than MIN_SHARED shared keys.
 */
export type Similarity = {
  shared: number;
  distance: number | null;
  correlation: number | null;
  similar: boolean;
};

/** Shared reads two shapes need before they can be called similar. */
export const MIN_SHARED = 3;
/** Most root mean square gap, in index points, two similar shapes may have. */
export const SIMILAR_DISTANCE = 6;
/** Least correlation two similar shapes need (unless both are flat). */
export const SIMILAR_CORRELATION = 0.75;
/** A shape whose root mean square is under this many index points is flat (an all-rounder). */
export const FLAT = 4;

const valid = (v: number | null | undefined): v is number =>
  typeof v === "number" && Number.isFinite(v);

/**
 * @function shapeOf
 * @param values {IndexValues} indexes by key
 * @returns {Partial<Record<K, number>>} each read index minus the mean of all read ones: above
 *          0 is a strength for the player's own level, below 0 a weakness
 */
export const shapeOf = <K extends string>(values: IndexValues<K>): Partial<Record<K, number>> => {
  const keys = (Object.keys(values) as K[]).filter((k) => valid(values[k]));
  const mean = keys.reduce((n, k) => n + (values[k] as number), 0) / (keys.length || 1);
  const out: Partial<Record<K, number>> = {};
  for (const k of keys) out[k] = (values[k] as number) - mean;
  return out;
};

/**
 * @function skillShape
 * @param index {SkillIndex} a skill index
 * @returns {Partial<Record<Skill, number>>} per read skill its index minus the player's mean
 */
export const skillShape = (index: SkillIndex): Partial<Record<Skill, number>> =>
  shapeOf(indexValues(index));

/**
 * @function subSkillShape
 * @param subs {Record<SubSkill, SubSkillRead>} sub-skill reads
 * @returns {Partial<Record<SubSkill, number>>} per indexed sub-skill its index minus the mean of
 *          all indexed sub-skills
 */
export const subSkillShape = (
  subs: Record<SubSkill, SubSkillRead>,
): Partial<Record<SubSkill, number>> => shapeOf(subIndexValues(subs));

const indexValues = (index: SkillIndex): IndexValues<Skill> =>
  Object.fromEntries(SKILLS.map((s) => [s, index.skills[s]?.index ?? null])) as IndexValues<Skill>;

const subIndexValues = (subs: Record<SubSkill, SubSkillRead>): IndexValues<SubSkill> =>
  Object.fromEntries(
    (Object.keys(subs) as SubSkill[]).map((id) => [id, subs[id].index]),
  ) as IndexValues<SubSkill>;

/**
 * @function similarity
 * @param a {IndexValues} player a's indexes
 * @param b {IndexValues} player b's indexes
 * @returns {Similarity} over the keys both have, each side centred on its own mean so overall
 *          level drops out. similar only when the gap is at most SIMILAR_DISTANCE and the
 *          shapes move together (correlation at least SIMILAR_CORRELATION), or both are flat
 */
export const similarity = <K extends string>(a: IndexValues<K>, b: IndexValues<K>): Similarity => {
  const keys = (Object.keys(a) as K[]).filter((k) => valid(a[k]) && valid(b[k]));
  if (keys.length < MIN_SHARED)
    return { shared: keys.length, distance: null, correlation: null, similar: false };
  const pick = (v: IndexValues<K>): number[] => keys.map((k) => v[k] as number);
  const centre = (xs: number[]): number[] => {
    const mean = xs.reduce((n, x) => n + x, 0) / xs.length;
    return xs.map((x) => x - mean);
  };
  const ca = centre(pick(a));
  const cb = centre(pick(b));
  const sq = (xs: number[]): number => xs.reduce((n, x) => n + x * x, 0);
  const distance = Math.sqrt(sq(ca.map((x, i) => x - (cb[i] as number))) / keys.length);
  const cross = ca.reduce((n, x, i) => n + x * (cb[i] as number), 0);
  const norm = Math.sqrt(sq(ca) * sq(cb));
  const correlation = norm > 0 ? cross / norm : null;
  const flat = (xs: number[]): boolean => Math.sqrt(sq(xs) / xs.length) < FLAT;
  const together = (flat(ca) && flat(cb)) || (correlation ?? -1) >= SIMILAR_CORRELATION;
  return {
    shared: keys.length,
    distance,
    correlation,
    similar: distance <= SIMILAR_DISTANCE && together,
  };
};

/**
 * @function skillSimilarity
 * @param a {SkillIndex} player a's skill index
 * @param b {SkillIndex} player b's skill index
 * @returns {Similarity} how alike their skill shapes are
 */
export const skillSimilarity = (a: SkillIndex, b: SkillIndex): Similarity =>
  similarity(indexValues(a), indexValues(b));

/**
 * @function subSkillSimilarity
 * @param a {Record<SubSkill, SubSkillRead>} player a's sub-skills
 * @param b {Record<SubSkill, SubSkillRead>} player b's sub-skills
 * @returns {Similarity} how alike their sub-skill shapes are
 */
export const subSkillSimilarity = (
  a: Record<SubSkill, SubSkillRead>,
  b: Record<SubSkill, SubSkillRead>,
): Similarity => similarity(subIndexValues(a), subIndexValues(b));
