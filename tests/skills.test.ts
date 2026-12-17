/**
 * @file tests/skills.test.ts
 * @desc Demand, execution, accuracy and what a score shows.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import { describe, expect, it } from "vitest";
import { accuracyShown, demand, execution, shown } from "../src/index.js";
import { map, sample } from "./fixtures.js";

describe("demand", () => {
  it("reads each skill from the map", () => {
    expect(demand(map())).toEqual({
      aim: 3,
      speed: 2.5,
      stamina: 2.5,
      accuracy: 9,
      reading: 9.5,
      precision: 3,
    });
  });

  it("adds reading for HD, scales stamina by hard notes and precision by CS", () => {
    const d = demand(map({ speedNoteCount: 200, cs: 5, od: -1 }), ["HD"]);
    expect(d.reading).toBe(10.25);
    expect(d.stamina).toBeCloseTo(1.25);
    expect(d.precision).toBeCloseTo(3.75);
    expect(d.accuracy).toBe(0);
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
  it("scales demand by execution and accuracy by the score's accuracy", () => {
    const s = shown(sample({ accuracy: 0.945, misses: 1 }));
    expect(s.aim).toBeCloseTo(3 * 0.96);
    expect(s.accuracy).toBeCloseTo(4.5);
  });

  it("shows no accuracy on a fail", () => {
    expect(shown(sample({ passed: false })).accuracy).toBe(0);
  });
});
