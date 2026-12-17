/**
 * @file tests/fixtures.ts
 * @desc Helpers: a map after mods and a score on it, with overrides.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import type { MapDemand, Sample } from "../src/index.js";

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
