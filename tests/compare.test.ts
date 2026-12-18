/**
 * @file tests/compare.test.ts
 * @desc Comparing two players: even threshold, shared buckets, pool edges.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { describe, expect, it } from "vitest";
import { compareProfiles, edgeOf } from "../src/index.js";
import { map, profile } from "./fixtures.js";

describe("edgeOf", () => {
  it("is even under 3% of the larger value", () => {
    expect(edgeOf(100, 97.5).favours).toBe("even");
    expect(edgeOf(100, 96).favours).toBe("a");
    expect(edgeOf(1, 2).favours).toBe("b");
    expect(edgeOf(0, 0).favours).toBe("even");
  });
});

describe("compareProfiles", () => {
  it("compares skills, only shared buckets and pool maps", () => {
    const a = profile({ aim: 4 });
    const b = profile();
    b.buckets.DT = { count: 1, stars: 7, accuracy: 0.95, lastPlayed: "" };
    const c = compareProfiles(a, b, [{ key: "NM1", map: map({ aim: 3.8, od: 8, ar: 9 }) }]);
    expect(c.skills.aim.favours).toBe("a");
    expect(c.skills.speed.favours).toBe("even");
    expect(Object.keys(c.buckets)).toEqual(["NM"]);
    expect(c.maps?.[0]).toMatchObject({ key: "NM1", edge: { favours: "a" } });
    expect(compareProfiles(a, b).maps).toBeUndefined();
  });
});
