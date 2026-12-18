/**
 * @file src/team.ts
 * @desc Teams: who covers each skill and mod bucket, which skills the team is weak in, who
 *       should play each map of a pool, and pick and ban advice against another team.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { z } from "zod";
import { type FitInput, fitMap } from "./fit.js";
import type { Profile } from "./profile.js";
import { BUCKETS, type Bucket } from "./sample.js";
import { relative } from "./scale.js";
import { SKILLS, type Skill } from "./skills.js";

/** A team member: a caller's id (osu! id, username) and their profile. */
export type Member<P extends string = string> = { id: P; profile: Profile };

/** A team's coverage. */
export type TeamProfile = {
  skills: Record<Skill, { best: number; mean: number; holder: string }>;
  buckets: Partial<Record<Bucket, { best: number; holder: string }>>;
  weak: Skill[];
};

/** A skill this far under the team's usual level (for its star level) is weak. */
const WEAK = 0.1;

/** A load that can't be judged counts as this (well over). */
const UNKNOWN_LOAD = 2;

/**
 * @function teamProfile
 * @param members {readonly Member[]} the team
 * @returns {TeamProfile} per skill the best rating, its holder (first on ties) and the mean;
 *          per bucket the best stars; weak: skills whose best, set against what maps at the
 *          team's best NM (or any bucket) stars ask for, is 10%+ under the mean of all skills
 */
export const teamProfile = (members: readonly Member[]): TeamProfile => {
  const skills = {} as TeamProfile["skills"];
  for (const skill of SKILLS) {
    let best = 0;
    let holder = "";
    let sum = 0;
    for (const m of members) {
      const r = m.profile.skills[skill].rating;
      sum += r;
      if (r > best || holder === "") [best, holder] = [r, m.id];
    }
    skills[skill] = { best, holder, mean: members.length ? sum / members.length : 0 };
  }
  const buckets: TeamProfile["buckets"] = {};
  for (const bucket of BUCKETS)
    for (const m of members) {
      const read = m.profile.buckets[bucket];
      const now = buckets[bucket];
      if (read && (!now || read.stars > now.best))
        buckets[bucket] = { best: read.stars, holder: m.id };
    }
  const level = buckets.NM?.best ?? Math.max(0, ...Object.values(buckets).map((b) => b.best));
  const bests = Object.fromEntries(SKILLS.map((s) => [s, skills[s].best])) as Record<Skill, number>;
  const rel = level > 0 ? relative(bests, level) : null;
  const mean = rel ? SKILLS.reduce((n, s) => n + rel[s], 0) / SKILLS.length : 0;
  const weak = rel ? SKILLS.filter((s) => rel[s] < mean * (1 - WEAK)) : [];
  return { skills, buckets, weak };
};

const loadOf = (profile: Profile, input: FitInput): number => {
  const load = fitMap(profile, input).load;
  return Number.isFinite(load) ? load : UNKNOWN_LOAD;
};

const pickSize = (perMap: number, members: number): number =>
  Math.max(1, Math.min(4, members, Math.floor(perMap)));

/** Who plays a map and their mean load. */
export type Assignment<K extends string = string> = { key: K; players: string[]; load: number };

/**
 * @function assignPlayers
 * @param members {readonly Member[]} the team, in order of preference on ties
 * @param pool {readonly FitInput[]} the maps
 * @param options {{ perMap: number; maxShare?: number }} players per map (1 to 4) and the
 *        cap on maps per player as a share of the pool (default 0.6)
 * @returns {Assignment[]} in pool order. Maps are filled hardest (most stars) first with the
 *          lowest-load members under the cap; if too few are left under it, the cap gives way
 */
export const assignPlayers = <K extends string>(
  members: readonly Member[],
  pool: readonly FitInput<K>[],
  options: { perMap: number; maxShare?: number },
): Assignment<K>[] => {
  if (members.length === 0) return pool.map((p) => ({ key: p.key, players: [], load: 0 }));
  const size = pickSize(options.perMap, members.length);
  const cap = Math.max(1, Math.ceil((options.maxShare ?? 0.6) * pool.length));
  const used = new Map<string, number>();
  const out = new Map<number, Assignment<K>>();
  const order = pool
    .map((_, i) => i)
    .sort((a, b) => (pool[b]?.map.stars ?? 0) - (pool[a]?.map.stars ?? 0) || a - b);
  for (const index of order) {
    const input = pool[index] as FitInput<K>;
    const ranked = members
      .map((m, i) => ({ id: m.id, i, load: loadOf(m.profile, input) }))
      .sort((a, b) => a.load - b.load || a.i - b.i);
    const free = ranked.filter((r) => (used.get(r.id) ?? 0) < cap);
    const chosen = [...free, ...ranked.filter((r) => !free.includes(r))].slice(0, size);
    for (const c of chosen) used.set(c.id, (used.get(c.id) ?? 0) + 1);
    out.set(index, {
      key: input.key,
      players: chosen.map((c) => c.id),
      load: chosen.reduce((n, c) => n + c.load, 0) / chosen.length,
    });
  }
  return pool.map((_, i) => out.get(i) as Assignment<K>);
};

/** One draft step: who, ban or pick, which map. */
export const DraftStepSchema = z.object({
  side: z.enum(["us", "them"]),
  action: z.enum(["ban", "pick"]),
  key: z.string().min(1).max(16),
});

/** One draft step. */
export type DraftStep<K extends string = string> = {
  side: "us" | "them";
  action: "ban" | "pick";
  key: K;
};

/** Both teams' load on a map; edge = theirs - ours, positive favours us. */
export type MapEdge<K extends string = string> = {
  key: K;
  ours: number;
  theirs: number;
  edge: number;
};

/** Draft advice. */
export type DraftAdvice<K extends string = string> = {
  edges: MapEdge<K>[];
  ban: K | null;
  pick: K | null;
};

/**
 * @function teamLoad
 * @param members {readonly Member[]} a team
 * @param input {FitInput} a map
 * @param perMap {number} players per map
 * @returns {number} the mean of the perMap lowest member loads (unknown loads count as 2);
 *          2 for an empty team
 */
export const teamLoad = (members: readonly Member[], input: FitInput, perMap: number): number => {
  if (members.length === 0) return UNKNOWN_LOAD;
  const loads = members.map((m) => loadOf(m.profile, input)).sort((a, b) => a - b);
  const chosen = loads.slice(0, pickSize(perMap, members.length));
  return chosen.reduce((n, l) => n + l, 0) / chosen.length;
};

/**
 * @function draftAdvice
 * @param us {readonly Member[]} our team
 * @param them {readonly Member[]} the other team
 * @param pool {readonly FitInput[]} the maps
 * @param options {{ perMap: number; taken?: readonly DraftStep[]; reserved?: readonly string[] }}
 *        maps already banned or picked, and maps nobody may pick or ban (a tiebreaker)
 * @returns {DraftAdvice} every open map best for us first (ties in pool order), our best pick
 *          (largest edge) and best ban (smallest edge), null when no map is open
 */
export const draftAdvice = <K extends string>(
  us: readonly Member[],
  them: readonly Member[],
  pool: readonly FitInput<K>[],
  options: { perMap: number; taken?: readonly DraftStep<K>[]; reserved?: readonly K[] },
): DraftAdvice<K> => {
  const closed = new Set<string>([
    ...(options.taken ?? []).map((t) => t.key),
    ...(options.reserved ?? []),
  ]);
  const edges = pool
    .filter((p) => !closed.has(p.key))
    .map((p, i) => {
      const ours = teamLoad(us, p, options.perMap);
      const theirs = teamLoad(them, p, options.perMap);
      return { i, edge: { key: p.key, ours, theirs, edge: theirs - ours } };
    })
    .sort((a, b) => b.edge.edge - a.edge.edge || a.i - b.i)
    .map((e) => e.edge);
  const ban = [...edges].sort((a, b) => a.edge - b.edge)[0];
  return { edges, pick: edges[0]?.key ?? null, ban: ban?.key ?? null };
};
