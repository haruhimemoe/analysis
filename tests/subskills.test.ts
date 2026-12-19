/**
 * @file tests/subskills.test.ts
 * @desc Sub-skill demand, shares per skill, and reads from shaped samples.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import {
  buildSubSkills,
  type MapShape,
  SampleSchema,
  SUB_SKILL_IDS,
  subDemand,
  subShares,
} from "../src/index.js";
import { map, NOW, sample } from "./fixtures.js";

const shape = (over: Partial<MapShape> = {}): MapShape => ({
  jumpShare: 0.35,
  flowShare: 0,
  sliderShare: 0.2,
  sharpShare: 0.5,
  burstShare: 0.1,
  streamShare: 0,
  deathShare: 0,
  longestRun: 6,
  rhythmChange: 0.6,
  ...over,
});

describe("subDemand", () => {
  it("splits each skill by the map's shape", () => {
    const d = subDemand(map({ sliderFactor: 0.9, ar: 10, cs: 5 }), shape(), ["HD"]);
    expect(d["aim.jumps"]).toBe(3);
    expect(d["aim.flow"]).toBe(0);
    expect(d["aim.sliders"]).toBeCloseTo(3 * 0.5 * 0.6);
    expect(d["speed.bursts"]).toBeCloseTo(1);
    expect(d["precision.sharpAngles"]).toBeCloseTo(3.75 * 1.5);
    expect(d["accuracy.rhythm"]).toBeCloseTo(9 * (0.5 + 1.5 / 1.5));
    expect(d["reading.highAr"]).toBe(10.75);
    expect(d["reading.hidden"]).toBe(10.75);
    expect(d["reading.lowAr"]).toBe(0);
    expect(d["precision.smallCs"]).toBeCloseTo(3.75);
  });
});

describe("subShares", () => {
  it("sums to 1 per skill, or 0 when a skill has none", () => {
    const s = subShares(map({ ar: 9.5 }), shape());
    expect(s["aim.jumps"] + s["aim.flow"] + s["aim.sliders"]).toBeCloseTo(1);
    expect(s["stamina.sustained"]).toBe(1);
    expect(s["reading.lowAr"] + s["reading.highAr"] + s["reading.hidden"]).toBe(0);
  });
});

describe("buildSubSkills", () => {
  it("reads only shaped samples and indexes from 3 samples on the parent's scale", () => {
    const shaped = [1, 2, 3].map(() => sample({ shape: shape() }));
    const subs = buildSubSkills([...shaped, sample()], 6, { now: NOW });
    expect(Object.keys(subs)).toEqual([...SUB_SKILL_IDS]);
    expect(subs["aim.jumps"]).toMatchObject({ rating: 3, samples: 3, index: 48 });
    expect(subs["aim.jumps"].drivers).toHaveLength(3);
    expect(subs["aim.flow"]).toMatchObject({ rating: 0, samples: 0, index: null });
  });

  it("has no index under 3 samples or without stars", () => {
    const two = [1, 2].map(() => sample({ shape: shape() }));
    expect(buildSubSkills(two, 6, { now: NOW })["aim.jumps"].index).toBeNull();
    const three = [1, 2, 3].map(() => sample({ shape: shape() }));
    expect(buildSubSkills(three, null, { now: NOW })["aim.jumps"].index).toBeNull();
  });

  it("reads accuracy sub-skills from accuracy, not combo", () => {
    const choked = [1, 2, 3].map(() => sample({ shape: shape(), misses: 3, combo: 100 }));
    const subs = buildSubSkills(choked, 6, { now: NOW });
    expect(subs["accuracy.od"].rating).toBeCloseTo(9);
    expect(subs["aim.jumps"].rating).toBeLessThan(3);
  });
});

describe("SampleSchema", () => {
  it("accepts samples with and without a shape", () => {
    expect(SampleSchema.safeParse(sample()).success).toBe(true);
    expect(SampleSchema.safeParse(sample({ shape: shape() })).success).toBe(true);
    expect(SampleSchema.safeParse(sample({ shape: shape({ jumpShare: 2 }) })).success).toBe(false);
  });
});
