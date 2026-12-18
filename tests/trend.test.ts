/**
 * @file tests/trend.test.ts
 * @desc Skill drivers and monthly trends.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { describe, expect, it } from "vitest";
import { skillDrivers, skillTrend } from "../src/index.js";
import { map, NOW, sample } from "./fixtures.js";

describe("skillDrivers", () => {
  it("lists the scores showing most of a skill, once each, with recency weights", () => {
    const strong = sample({ map: map({ aim: 5 }) });
    const old = sample({ map: map({ aim: 4 }), playedAt: "2025-12-16T00:00:00Z" });
    const drivers = skillDrivers([sample(), strong, old, strong], "aim", { now: NOW, top: 2 });
    expect(drivers.map((d) => d.scoreId)).toEqual([strong.scoreId, old.scoreId]);
    expect(drivers[1]?.weight).toBeCloseTo(0.5);
  });
});

describe("skillTrend", () => {
  it("averages each month's best values, oldest first, skipping empty months", () => {
    const trend = skillTrend(
      [
        sample({ playedAt: "2026-11-02T00:00:00Z", map: map({ aim: 4 }) }),
        sample({ playedAt: "2026-11-20T00:00:00Z", map: map({ aim: 2 }) }),
        sample({ playedAt: "2026-08-01T00:00:00Z" }),
      ],
      "aim",
    );
    expect(trend).toEqual([
      { month: "2026-08", value: 3, samples: 1 },
      { month: "2026-11", value: 3, samples: 2 },
    ]);
  });
});
