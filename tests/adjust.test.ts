/**
 * @file tests/adjust.test.ts
 * @desc Excluded sessions and scores, ignored chokes, the schema.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import { describe, expect, it } from "vitest";
import { AdjustmentsSchema, judge } from "../src/index.js";
import { sample } from "./fixtures.js";

describe("judge", () => {
  it("keeps everything with no adjustments", () => {
    expect(judge([sample()]).map((j) => [j.excluded, j.ignoreChokes])).toEqual([[false, false]]);
  });

  it("excludes an off-day session and single scores", () => {
    const offDay = sample({ playedAt: "2026-12-17T05:00:00Z" });
    const dropped = sample();
    const kept = sample();
    const out = judge([offDay, dropped, kept], {
      excludeRanges: [{ from: "2026-12-17T00:00:00Z", to: "2026-12-17T23:59:59Z", reason: "off" }],
      excludeScores: [dropped.scoreId],
    });
    expect(out.map((j) => j.excluded)).toEqual([true, true, false]);
  });

  it("never excludes a sample with an unreadable date by range", () => {
    const out = judge([sample({ playedAt: "soon" })], {
      excludeRanges: [{ from: "2000-01-01T00:00:00Z", to: "2100-01-01T00:00:00Z" }],
    });
    expect(out[0]?.excluded).toBe(false);
  });

  it("ignores chokes per bucket", () => {
    const out = judge([sample({ mods: ["HD", "DT"] }), sample()], { ignoreChokes: ["DT"] });
    expect(out.map((j) => j.ignoreChokes)).toEqual([true, false]);
  });
});

describe("AdjustmentsSchema", () => {
  it("takes partial claims and rejects unknown skills", () => {
    expect(AdjustmentsSchema.parse({ claims: { aim: "strong" } })).toEqual({
      claims: { aim: "strong" },
    });
    expect(AdjustmentsSchema.safeParse({ claims: { luck: "strong" } }).success).toBe(false);
  });
});
