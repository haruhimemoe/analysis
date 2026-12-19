/**
 * @file src/sample.ts
 * @desc The inputs: a map's difficulty as a player meets it (after mods), and a sample, one
 *       score on that map. Callers compute MapDemand with a difficulty calculator (rosu-pp or
 *       lazer's) using the score's mods and clock rate; this package never calculates
 *       difficulty itself. Also sorts a score's mods into the bucket a mappool would use.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { z } from "zod";
import { MapShapeSchema } from "./shape.js";

/** A map's difficulty after mods: star rating, its parts, and the settings a player sees. */
export const MapDemandSchema = z.object({
  stars: z.number().nonnegative(),
  aim: z.number().nonnegative(),
  speed: z.number().nonnegative(),
  flashlight: z.number().nonnegative(),
  sliderFactor: z.number().min(0).max(1),
  speedNoteCount: z.number().nonnegative(),
  ar: z.number().min(-10).max(13),
  od: z.number().min(-10).max(13),
  cs: z.number().min(0).max(10),
  bpm: z.number().positive(),
  lengthSec: z.number().positive(),
  objects: z.number().int().positive(),
});

/** A map's difficulty after mods. */
export type MapDemand = z.infer<typeof MapDemandSchema>;

/** Where a score came from. Pinned scores are ones the player chose to show. */
export const SOURCES = ["pinned", "best", "recent", "firsts", "other"] as const;

/** One of SOURCES. */
export type Source = (typeof SOURCES)[number];

/** One score, reduced to what the analysis needs. shape is optional: without it a score counts
 * toward skills only, never sub-skills. */
export const SampleSchema = z.object({
  scoreId: z.number().int().positive(),
  beatmapId: z.number().int().positive(),
  mods: z.array(z.string().min(1).max(4)),
  source: z.enum(SOURCES),
  playedAt: z.string().min(1),
  accuracy: z.number().min(0).max(1),
  misses: z.number().int().nonnegative(),
  combo: z.number().int().nonnegative(),
  maxCombo: z.number().int().positive(),
  passed: z.boolean(),
  map: MapDemandSchema,
  shape: MapShapeSchema.optional(),
});

/** One score. */
export type Sample = z.infer<typeof SampleSchema>;

/** The mod groups a mappool slot or a profile breakdown uses. */
export const BUCKETS = ["NM", "HD", "HR", "HDHR", "DT", "HT", "EZ", "FL"] as const;

/** One of BUCKETS. */
export type Bucket = (typeof BUCKETS)[number];

/** Mods that change nothing a player has to do. */
const NEUTRAL = new Set(["CL", "NF", "SD", "PF", "SO", "TD", "MR"]);

/**
 * @function bucketOf
 * @param mods {readonly string[]} a score's mod acronyms
 * @returns {Bucket} the group it belongs to: rate mods first, then FL, EZ, HR and HD
 */
export const bucketOf = (mods: readonly string[]): Bucket => {
  const set = new Set(mods.map((m) => m.toUpperCase()).filter((m) => !NEUTRAL.has(m)));
  if (set.has("DT") || set.has("NC")) return "DT";
  if (set.has("HT") || set.has("DC")) return "HT";
  if (set.has("FL")) return "FL";
  if (set.has("EZ")) return "EZ";
  if (set.has("HR")) return set.has("HD") ? "HDHR" : "HR";
  if (set.has("HD")) return "HD";
  return "NM";
};

/**
 * @function hasHidden
 * @param mods {readonly string[]} a score's mod acronyms
 * @returns {boolean} whether HD is on
 */
export const hasHidden = (mods: readonly string[]): boolean =>
  mods.some((m) => m.toUpperCase() === "HD");
