/**
 * @file tests/profile.test.ts
 * @desc Ratings, recency, duplicates, adjustments, buckets and refusals.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import { buildProfile } from "../src/index.js";
import { map, NOW, sample } from "./fixtures.js";

const value = <T>(r: { ok: true; value: T } | { ok: false }): T => {
  if (!r.ok) throw new Error("expected ok");
  return r.value;
};

describe("buildProfile", () => {
  it("rates a skill near the best scores, recent ones first", () => {
    const p = value(
      buildProfile(
        [
          sample({ map: map({ aim: 4 }) }),
          sample({ map: map({ aim: 2 }), playedAt: "2016-12-01T00:00:00Z" }),
        ],
        { now: NOW },
      ),
    );
    expect(p.skills.aim.peak).toBe(4);
    expect(p.skills.aim.rating).toBeGreaterThan(3.9);
    expect(p.skills.aim.rating).toBeLessThan(4);
    expect(p.skills.aim.samples).toBe(2);
    expect(p.skills.aim.claim).toBeNull();
  });

  it("follows usual play, not one pop-off", () => {
    const usual = [3, 3.1, 2.9, 3, 3.05].map((aim) => sample({ map: map({ aim }) }));
    const p = value(buildProfile([...usual, sample({ map: map({ aim: 6 }) })], { now: NOW }));
    expect(p.skills.aim.rating).toBeCloseTo(3.01);
    expect(p.skills.aim.peak).toBe(6);
    expect(p.skills.aim.outliers).toBe(1);
  });

  it("counts a duplicate score once and reports exclusions", () => {
    const s = sample();
    const off = sample({ playedAt: "2026-12-15T12:00:00Z" });
    const p = value(
      buildProfile([s, s, off], {
        now: NOW,
        adjustments: {
          excludeRanges: [{ from: "2026-12-15T00:00:00Z", to: "2026-12-15T23:59:59Z" }],
          claims: { tapping: "weak" },
        },
      }),
    );
    expect(p.used).toBe(1);
    expect(p.excluded).toBe(1);
    expect(p.skills.tapping.claim).toBe("weak");
  });

  it("lets ignored chokes keep a farm score's full value", () => {
    const choke = sample({ mods: ["DT"], misses: 5, combo: 100 });
    const plain = value(buildProfile([choke], { now: NOW }));
    const farm = value(buildProfile([choke], { now: NOW, adjustments: { ignoreChokes: ["DT"] } }));
    expect(farm.skills.aim.rating).toBe(3);
    expect(plain.skills.aim.rating).toBeLessThan(3);
  });

  it("reads buckets from passes", () => {
    const p = value(
      buildProfile(
        [
          sample({ mods: ["HR"], map: map({ stars: 6.5 }), accuracy: 0.97 }),
          sample({ mods: ["HR"], passed: false, playedAt: "2026-12-10T00:00:00Z" }),
          sample(),
        ],
        { now: NOW },
      ),
    );
    expect(p.buckets.HR).toEqual({
      count: 2,
      stars: 6.5,
      accuracy: 0.97,
      lastPlayed: "2026-12-10T00:00:00Z",
    });
    expect(p.buckets.NM?.count).toBe(1);
    expect(p.buckets.DT).toBeUndefined();
  });

  it("weighs an unreadable date as zero and confidence by recent samples", () => {
    const p = value(buildProfile([sample({ playedAt: "?" }), sample()], { now: NOW, top: 4 }));
    expect(p.skills.aim.confidence).toBeCloseTo(0.25, 1);
  });

  it("refuses bad options and empty input", () => {
    expect(buildProfile([sample()], { now: NOW, top: 0 })).toMatchObject({
      ok: false,
      error: { code: "bad-input" },
    });
    expect(buildProfile([], { now: NOW })).toMatchObject({ ok: false, error: { code: "empty" } });
  });
});
