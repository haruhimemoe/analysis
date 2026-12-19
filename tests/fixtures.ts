/**
 * @file tests/fixtures.ts
 * @desc Helpers: a map after mods, a map shape and a score on it, with overrides.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import type { MapDemand, MapShape, Profile, Sample, Skill } from "../src/index.js";

/** A 6* map with 3 aim and 2.5 speed. */
export const map = (over: Partial<MapDemand> = {}): MapDemand => ({
  stars: 6,
  aim: 3,
  speed: 2.5,
  flashlight: 0,
  sliderFactor: 1,
  speedNoteCount: 800,
  ar: 9.5,
  od: 9,
  cs: 4,
  bpm: 180,
  lengthSec: 120,
  objects: 600,
  ...over,
});

/** A plain shape: nothing in it reaches FOCUS_MIN for alt or tech. */
export const shape = (over: Partial<MapShape> = {}): MapShape => ({
  jumpShare: 0.1,
  flowShare: 0,
  sliderShare: 0.1,
  sharpShare: 0,
  burstShare: 0,
  streamShare: 0,
  deathShare: 0,
  longestRun: 3,
  rhythmChange: 0,
  ...over,
});

let next = 1;

/** A clean NoMod pass at 99% on map(), played 2026-12-01. */
export const sample = (over: Partial<Sample> = {}): Sample => ({
  scoreId: next++,
  beatmapId: 1,
  mods: [],
  source: "pinned",
  playedAt: "2026-12-01T00:00:00Z",
  accuracy: 0.99,
  misses: 0,
  combo: 1000,
  maxCombo: 1000,
  passed: true,
  map: map(),
  ...over,
});

/** The date the tests run "at". */
export const NOW = new Date("2026-12-16T00:00:00Z");

/** A profile with the given ratings (others as map()'s demand, precision as aim) and NM stars. */
export const profile = (ratings: Partial<Record<Skill, number>> = {}, nmStars = 6): Profile => {
  const base: Record<Skill, number> = {
    aim: 3,
    tapping: 2.5,
    reading: 9.5,
    alt: 2.5,
    tech: 2.75,
    precision: ratings.aim ?? 3,
    ...ratings,
  };
  const skills = {} as Profile["skills"];
  for (const [skill, rating] of Object.entries(base) as [Skill, number][])
    skills[skill] = {
      rating,
      peak: rating,
      spread: 0,
      outliers: 0,
      confidence: 1,
      samples: 20,
      stars: 0,
      claim: null,
    };
  return {
    skills,
    buckets: {
      NM: { count: 10, stars: nmStars, accuracy: 0.98, lastPlayed: "2026-12-01T00:00:00Z" },
    },
    used: 10,
    excluded: 0,
  };
};
