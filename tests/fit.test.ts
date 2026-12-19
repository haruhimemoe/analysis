/**
 * @file tests/fit.test.ts
 * @desc Map fit verdicts and bottlenecks, pool order, practice plans.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import { buildProfile, fitMap, fitPool, type Profile, practicePlan } from "../src/index.js";
import { map, NOW, sample } from "./fixtures.js";

const player = (): Profile => {
  const r = buildProfile([sample()], { now: NOW });
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
};

describe("fitMap", () => {
  it("calls the same map playable", () => {
    const fit = fitMap(player(), { key: "NM1", map: map() });
    expect(fit.verdict).toBe("playable");
    expect(fit.load).toBeCloseTo(1);
  });

  it.each([
    [{ aim: 2.5, speed: 2, od: 8, ar: 9 }, "comfortable", "reading"],
    [{ aim: 3.3 }, "stretch", "aim"],
    [{ speed: 3.5 }, "over", "tapping"],
  ] as const)("%j is %s, limited by %s", (over, verdict, bottleneck) => {
    const fit = fitMap(player(), { key: "x", map: map(over) });
    expect(fit.verdict).toBe(verdict);
    expect(fit.bottleneck).toBe(bottleneck);
  });

  it("is unknown when the map asks for a skill the player has no rating in", () => {
    const empty = player();
    empty.skills.tapping = { ...empty.skills.tapping, rating: 0, peak: 0 };
    expect(fitMap(empty, { key: "x", map: map() }).verdict).toBe("unknown");
  });

  it("skips skills the map barely asks for", () => {
    const fit = fitMap(player(), { key: "x", map: map({ speed: 0.3, speedNoteCount: 0 }) });
    expect(fit.ratios.tapping).toBeUndefined();
    expect(fit.ratios.alt).toBeUndefined();
  });

  it("counts HD as reading demand", () => {
    expect(fitMap(player(), { key: "x", map: map(), mods: ["HD"] }).bottleneck).toBe("reading");
  });
});

describe("fitPool and practicePlan", () => {
  const inputs = [
    { key: "hard", map: map({ aim: 3.3 }) },
    { key: "easy", map: map({ aim: 2, speed: 2, od: 8, ar: 9 }) },
    { key: "fast", map: map({ speed: 2.6 }) },
    { key: "wall", map: map({ aim: 5 }) },
  ];

  it("sorts by load", () => {
    expect(fitPool(player(), inputs).map((f) => f.key)).toEqual(["easy", "fast", "hard", "wall"]);
  });

  it("groups playable and stretch maps by bottleneck", () => {
    const plan = practicePlan(player(), inputs);
    expect(plan.aim?.map((f) => f.key)).toEqual(["hard"]);
    expect(plan.tapping?.map((f) => f.key)).toEqual(["fast"]);
    expect(Object.keys(plan).sort()).toEqual(["aim", "tapping"]);
  });
});
