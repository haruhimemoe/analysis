/**
 * @file tests/team.test.ts
 * @desc Team coverage, player assignment and draft advice.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import { assignPlayers, draftAdvice, teamProfile } from "../src/index.js";
import { map, profile } from "./fixtures.js";

const aimer = { id: "aimer", profile: profile({ aim: 4, tapping: 2 }) };
const streamer = { id: "streamer", profile: profile({ aim: 2.4, tapping: 3.5, alt: 3.5 }) };
const allround = { id: "allround", profile: profile() };

const pool = [
  { key: "NM1", map: map({ aim: 3.8, speed: 1.8, od: 8, ar: 9, stars: 6.5 }) },
  { key: "NM2", map: map({ speed: 3.3, aim: 2, od: 8, ar: 9, stars: 6.4 }) },
  { key: "NM3", map: map({ aim: 2.5, speed: 2, od: 8, ar: 9, stars: 5 }) },
  { key: "TB", map: map({ stars: 7 }) },
];

describe("teamProfile", () => {
  it("names the holder of each best and the weak skills", () => {
    const t = teamProfile([aimer, streamer, { id: "x", profile: profile({ reading: 6.5 }) }]);
    expect(t.skills.aim).toMatchObject({ best: 4, holder: "aimer" });
    expect(t.skills.tapping.holder).toBe("streamer");
    expect(t.skills.reading.mean).toBeCloseTo(8.5);
    expect(t.buckets.NM?.holder).toBe("aimer");
    const weakAcc = teamProfile([
      { id: "a", profile: profile({ reading: 6, aim: 3.3, tapping: 3.1, alt: 3.1, tech: 3.2 }) },
    ]);
    expect(weakAcc.weak).toEqual(["reading"]);
  });
});

describe("assignPlayers", () => {
  const team = [allround, aimer, streamer];

  it("puts the lowest-load players on each map", () => {
    const a = assignPlayers(team, pool, { perMap: 1, maxShare: 1 });
    expect(a.map((x) => x.key)).toEqual(["NM1", "NM2", "NM3", "TB"]);
    expect(a[0]?.players).toEqual(["aimer"]);
    expect(a[1]?.players).toEqual(["streamer"]);
  });

  it("respects perMap and maxShare and is deterministic", () => {
    const run = () => assignPlayers(team, pool, { perMap: 2, maxShare: 0.75 });
    const a = run();
    expect(a.every((x) => x.players.length === 2)).toBe(true);
    const counts = new Map<string, number>();
    for (const p of a.flatMap((x) => x.players)) counts.set(p, (counts.get(p) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(3);
    expect(run()).toEqual(a);
  });

  it("breaks ties by member order", () => {
    const twins = [
      { id: "first", profile: profile() },
      { id: "second", profile: profile() },
    ];
    expect(assignPlayers(twins, pool.slice(0, 1), { perMap: 1 })[0]?.players).toEqual(["first"]);
  });
});

describe("draftAdvice", () => {
  const us = [aimer];
  const them = [streamer];

  it("picks our best map and bans theirs", () => {
    const d = draftAdvice(us, them, pool, { perMap: 1, reserved: ["TB"] });
    expect(d.pick).toBe("NM1");
    expect(d.ban).toBe("NM2");
    expect(d.edges.map((e) => e.key)).not.toContain("TB");
    expect(d.edges[0]?.edge).toBeGreaterThan(0);
  });

  it("never suggests a taken or reserved map", () => {
    const d = draftAdvice(us, them, pool, {
      perMap: 1,
      reserved: ["TB"],
      taken: [
        { side: "them", action: "ban", key: "NM1" },
        { side: "us", action: "pick", key: "NM2" },
      ],
    });
    expect(d).toMatchObject({ pick: "NM3", ban: "NM3" });
    const none = draftAdvice(us, them, pool.slice(0, 1), {
      perMap: 1,
      taken: [{ side: "us", action: "ban", key: "NM1" }],
    });
    expect(none).toEqual({ edges: [], pick: null, ban: null });
  });
});
