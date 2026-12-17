/**
 * @file scripts/smoke.mjs
 * @desc Imports the built package through its own exports map, the way Node consumers will,
 *       builds a profile from one score and fits a map to it. Run by `bun run test:dist`.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const { buildProfile, fitMap, SampleSchema } = await import("@haruhimemoe/analysis");
assert.ok(existsSync("dist/index.d.ts"), "types are built");

const map = {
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
};
const sample = SampleSchema.parse({
  scoreId: 1,
  beatmapId: 1,
  mods: ["CL"],
  source: "pinned",
  playedAt: "2026-12-01T00:00:00Z",
  accuracy: 0.99,
  misses: 0,
  combo: 1000,
  maxCombo: 1000,
  passed: true,
  map,
});
const profile = buildProfile([sample], { now: new Date("2026-12-16T00:00:00Z") });
assert.ok(profile.ok);
assert.equal(profile.value.skills.aim.rating, 3);
assert.equal(fitMap(profile.value, { key: "NM1", map: { ...map, aim: 4 } }).verdict, "over");

console.log("smoke: ok");
