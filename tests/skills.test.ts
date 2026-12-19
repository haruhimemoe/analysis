/**
 * @file tests/skills.test.ts
 * @desc The taxonomy, demand (with the alt and tech gates), execution and what a score shows.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import {
  accuracyShown,
  countsForStamina,
  demand,
  execution,
  SKILLS,
  shown,
  TIERS,
  tierOf,
} from "../src/index.js";
import { map, sample, shape } from "./fixtures.js";

describe("taxonomy", () => {
  it("puts aim and tapping in core, reading alone, and alt, tech, precision in tourney", () => {
    expect(TIERS.flatMap((t) => SKILLS.filter((s) => tierOf(s) === t))).toEqual([
      "aim",
      "tapping",
      "reading",
      "alt",
      "tech",
      "precision",
    ]);
  });
});

describe("demand", () => {
  it("reads core skills from the map and asks for no alt or tech without a shape", () => {
    const d = demand(map());
    expect(d).toMatchObject({ aim: 3, tapping: 2.5, reading: 9.5, alt: 0, tech: 0 });
    expect(d.precision).toBeCloseTo(3 * 0.98);
  });

  it("asks for alt and tech only when the shape is mostly about them", () => {
    expect(demand(map(), [], shape({ spacedStreamShare: 0.1 })).alt).toBe(0);
    expect(demand(map(), [], shape({ spacedStreamShare: 0.2 })).alt).toBe(2.5);
    expect(demand(map(), [], shape({ rhythmChange: 0.3 })).tech).toBe(2.75);
    expect(demand(map(), [], shape({ rhythmChange: 0.1 })).tech).toBe(0);
  });

  it("adds reading for HD and scales precision by CS and OD", () => {
    const d = demand(map({ cs: 5, od: 10 }), ["HD"]);
    expect(d.reading).toBe(10.25);
    expect(d.precision).toBeCloseTo(3.75);
  });
});

describe("execution", () => {
  it("is 1 for a full combo pass", () => {
    expect(execution(sample())).toBe(1);
  });

  it("drops for misses, breaks and fails", () => {
    expect(execution(sample({ misses: 2, combo: 500 }))).toBeCloseTo(0.96 ** 2 * 0.5 ** 0.3);
    expect(execution(sample({ passed: false }))).toBe(0.5);
  });

  it("ignores chokes when asked", () => {
    expect(execution(sample({ misses: 5, combo: 10 }), { ignoreChokes: true })).toBe(1);
  });
});

describe("accuracyShown", () => {
  it("maps 90% to 0 and 99% or more to 1", () => {
    expect(accuracyShown(0.85)).toBe(0);
    expect(accuracyShown(0.945)).toBeCloseTo(0.5);
    expect(accuracyShown(1)).toBe(1);
  });
});

describe("shown", () => {
  it("scales demand by execution, and precision by accuracy too", () => {
    const s = shown(sample({ accuracy: 0.945, misses: 1 }));
    expect(s.aim).toBeCloseTo(3 * 0.96);
    expect(s.precision).toBeCloseTo(3 * 0.98 * 0.96 * 0.75);
  });

  it("reads alt from the sample's shape", () => {
    expect(shown(sample({ shape: shape({ cutStreamShare: 0.2 }) })).alt).toBe(2.5);
  });
});

describe("countsForStamina", () => {
  it("needs a minute of play", () => {
    expect(countsForStamina(map({ lengthSec: 59 }))).toBe(false);
    expect(countsForStamina(map({ lengthSec: 60 }))).toBe(true);
  });
});
