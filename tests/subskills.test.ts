/**
 * @file tests/subskills.test.ts
 * @desc Sub-skill focus gates, shares per skill, and reads from evidence maps only.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import { buildSubSkills, SampleSchema, SUB_SKILL_IDS, subDemand, subShares } from "../src/index.js";
import { map, NOW, sample, shape } from "./fixtures.js";

describe("subDemand", () => {
  it("asks for a sub-skill at its parent's demand only when the map is about it", () => {
    const d = subDemand(
      map({ sliderFactor: 0.9, ar: 10, cs: 5, od: 10 }),
      shape({ jumpShare: 0.35, flowShare: 0.1, streamShare: 0.2, oddBurstShare: 0.1 }),
      ["HD"],
    );
    expect(d["aim.jumps"]).toBe(3);
    expect(d["aim.flow"]).toBe(0);
    expect(d["tapping.streams"]).toBe(2.5);
    expect(d["alt.oddCounts"]).toBe(2.5);
    expect(d["reading.highAr"]).toBe(10.75);
    expect(d["reading.hidden"]).toBe(10.75);
    expect(d["reading.lowAr"]).toBe(0);
    expect(d["precision.smallCs"]).toBeCloseTo(3.75);
    expect(d["precision.highOd"]).toBeCloseTo(3.75);
    expect(d["tapping.stamina"]).toBe(2.5);
  });

  it("reads difficulty-only sub-skills without a shape", () => {
    const d = subDemand(map({ ar: 8, lengthSec: 40 }), undefined);
    expect(d["reading.lowAr"]).toBe(8);
    expect(d["aim.jumps"]).toBe(0);
    expect(d["tapping.stamina"]).toBe(0);
  });
});

describe("subShares", () => {
  it("sums to 1 per skill, or 0 when the map has no focus on it", () => {
    const s = subShares(map({ ar: 9.5 }), shape({ jumpShare: 0.35, sliderShare: 0.2 }));
    expect(s["aim.jumps"] + s["aim.flow"] + s["aim.sliders"] + s["aim.sharpAngles"]).toBeCloseTo(1);
    expect(s["reading.lowAr"] + s["reading.highAr"] + s["reading.hidden"]).toBe(0);
  });
});

describe("buildSubSkills", () => {
  const jumps = shape({ jumpShare: 0.4 });

  it("reads from evidence maps and indexes from 3 samples on the parent's scale", () => {
    const shaped = [1, 2, 3].map(() => sample({ shape: jumps }));
    const subs = buildSubSkills([...shaped, sample()], 6, { now: NOW });
    expect(Object.keys(subs)).toEqual([...SUB_SKILL_IDS]);
    expect(subs["aim.jumps"]).toMatchObject({ rating: 3, samples: 3, index: 48 });
    expect(subs["aim.jumps"].drivers).toHaveLength(3);
    expect(subs["aim.flow"]).toMatchObject({ rating: 0, samples: 0, index: null });
  });

  it("does not let jump maps vouch for streams", () => {
    const hardJumps = [1, 2, 3].map(() => sample({ map: map({ speed: 4 }), shape: jumps }));
    const easyStreams = [1, 2, 3].map(() =>
      sample({ map: map({ speed: 2 }), shape: shape({ streamShare: 0.4 }) }),
    );
    const subs = buildSubSkills([...hardJumps, ...easyStreams], 6, { now: NOW });
    expect(subs["tapping.streams"].rating).toBe(2);
  });

  it("has no index under 3 samples or without stars", () => {
    const two = [1, 2].map(() => sample({ shape: jumps }));
    expect(buildSubSkills(two, 6, { now: NOW })["aim.jumps"].index).toBeNull();
    const three = [1, 2, 3].map(() => sample({ shape: jumps }));
    expect(buildSubSkills(three, null, { now: NOW })["aim.jumps"].index).toBeNull();
  });

  it("weighs accuracy into precision sub-skills", () => {
    const small = map({ cs: 5.5 });
    const sharp = [1, 2, 3].map(() => sample({ map: small, accuracy: 0.99 }));
    const sloppy = [1, 2, 3].map(() => sample({ map: small, accuracy: 0.9 }));
    const a = buildSubSkills(sharp, 6, { now: NOW })["precision.smallCs"].rating;
    const b = buildSubSkills(sloppy, 6, { now: NOW })["precision.smallCs"].rating;
    expect(b).toBeCloseTo(a / 2);
  });
});

describe("SampleSchema", () => {
  it("accepts samples with and without a shape, and old shapes without the 0.3.0 fields", () => {
    expect(SampleSchema.safeParse(sample()).success).toBe(true);
    expect(SampleSchema.safeParse(sample({ shape: shape() })).success).toBe(true);
    expect(SampleSchema.safeParse(sample({ shape: shape({ snapMix: 2 }) })).success).toBe(false);
  });
});
