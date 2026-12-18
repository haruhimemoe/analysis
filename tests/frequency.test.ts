/**
 * @file tests/frequency.test.ts
 * @desc Play frequency: time zones across DST, week windows, histograms, mappers, empty input.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { describe, expect, it } from "vitest";
import { type PlayTimes, playFrequency } from "../src/index.js";

const play = (playedAt: string, over: Partial<PlayTimes[number]> = {}): PlayTimes[number] => ({
  playedAt,
  mods: [],
  stars: 5.2,
  lengthSec: 100,
  beatmapId: 1,
  ...over,
});
const LA = { timeZone: "America/Los_Angeles", now: new Date("2026-03-12T12:00:00Z"), weeks: 3 };

describe("playFrequency", () => {
  it("places plays in local weekday and hour across the spring DST change", () => {
    const f = playFrequency(
      [
        play("2026-03-08T09:30:00Z"), // Sun 01:30 PST
        play("2026-03-08T10:30:00Z"), // Sun 03:30 PDT
        play("2026-03-09T07:30:00Z"), // Mon 00:30 PDT
      ],
      LA,
    );
    expect(f.byWeekdayHour[6]?.[1]).toBe(1);
    expect(f.byWeekdayHour[6]?.[3]).toBe(1);
    expect(f.byWeekdayHour[0]?.[0]).toBe(1);
    expect(f.perWeek).toEqual([
      { weekStart: "2026-02-23", plays: 0 },
      { weekStart: "2026-03-02", plays: 2 },
      { weekStart: "2026-03-09", plays: 1 },
    ]);
  });

  it("returns zeroed shapes for no plays", () => {
    const f = playFrequency([], LA);
    expect(f.byWeekdayHour).toHaveLength(7);
    expect(f.byWeekdayHour.flat().every((n) => n === 0)).toBe(true);
    expect(f.perWeek.map((w) => w.plays)).toEqual([0, 0, 0]);
    expect(f).toMatchObject({ modShare: {}, stars: [], lengths: [], mappers: [] });
  });

  it("shares mods, bins stars and lengths and ranks mappers", () => {
    const f = playFrequency(
      [
        play("2026-03-10T00:00:00Z", { mods: ["HD", "DT"], stars: 6.9, mapper: "b" }),
        play("2026-03-10T00:00:00Z", { mods: ["HD"], lengthSec: 30, mapper: "a" }),
        play("2026-03-10T00:00:00Z", { mapper: "b" }),
        play("2026-03-10T00:00:00Z", { mapper: "a" }),
        play("not a date"),
      ],
      LA,
    );
    expect(f.modShare).toEqual({ DT: 0.25, HD: 0.25, NM: 0.5 });
    expect(f.stars).toHaveLength(14);
    expect(f.stars[10]).toEqual({ from: 5, to: 5.5, count: 3 });
    expect(f.lengths).toEqual([
      { from: 0, to: 60, count: 1 },
      { from: 60, to: 120, count: 3 },
    ]);
    expect(f.mappers).toEqual([
      { name: "a", plays: 2 },
      { name: "b", plays: 2 },
    ]);
  });
});
