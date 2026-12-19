/**
 * @file tests/compare.test.ts
 * @desc Comparing two players: even threshold, shared buckets, pool edges, and shape
 *       similarity on synthetic players that must and must not match.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import {
  buildProfile,
  buildSubSkills,
  compareProfiles,
  edgeOf,
  type MapDemand,
  type MapShape,
  profileIndex,
  type Sample,
  shapeOf,
  similarity,
  skillShape,
  skillSimilarity,
  subSkillShape,
  subSkillSimilarity,
} from "../src/index.js";
import { map, NOW, profile, sample, shape } from "./fixtures.js";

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
    expect(c.skills.tapping.favours).toBe("even");
    expect(Object.keys(c.buckets)).toEqual(["NM"]);
    expect(c.maps?.[0]).toMatchObject({ key: "NM1", edge: { favours: "a" } });
    expect(compareProfiles(a, b).maps).toBeUndefined();
  });
});

/** How a synthetic player does on each kind of map, as a share of their level's star part. */
type Style = { jumps: number; streams: number; tech: number; lowAr: number };

const MAPS_PER_KIND = 6;

/** Scores for a player at `stars` whose hardest clean maps of each kind follow `style`. */
const player = (style: Style, stars: number): Sample[] => {
  const part = stars * 0.52;
  const kinds: [MapDemand, MapShape][] = [
    [
      map({ stars, aim: part * style.jumps, speed: part * 0.7 }),
      shape({ jumpShare: 0.5, sharpShare: 0.3 }),
    ],
    [
      map({ stars, aim: part * 0.7, speed: part * style.streams }),
      shape({ jumpShare: 0, streamShare: 0.5, spacedStreamShare: 0.3, cutStreamShare: 0.2 }),
    ],
    [
      map({ stars, aim: part * style.tech, speed: part * style.tech, sliderFactor: 0.8 }),
      shape({ rhythmChange: 0.5, snapMix: 0.4, sliderShare: 0.4 }),
    ],
    [map({ stars, ar: 8.5 + 2 * (style.lowAr - 1), aim: part }), shape()],
  ];
  return kinds.flatMap(([m, s]) =>
    Array.from({ length: MAPS_PER_KIND }, (_, i) =>
      sample({ map: { ...m, aim: m.aim * (1 - i * 0.01) }, shape: s }),
    ),
  );
};

const read = (style: Style, stars: number) => {
  const samples = player(style, stars);
  const built = buildProfile(samples, { now: NOW });
  if (!built.ok) throw new Error("no profile");
  const index = profileIndex(built.value);
  if (!index) throw new Error("no index");
  return { index, subs: buildSubSkills(samples, index.stars, { now: NOW }) };
};

describe("similarity", () => {
  const aimer: Style = { jumps: 1.3, streams: 0.75, tech: 0.9, lowAr: 1 };
  const streamer: Style = { jumps: 0.75, streams: 1.3, tech: 0.9, lowAr: 1 };
  const techer: Style = { jumps: 0.9, streams: 0.9, tech: 1.3, lowAr: 1.2 };

  it.each([
    ["an aimer and a streamer", aimer, streamer],
    ["an aimer and a tech player", aimer, techer],
    ["a streamer and a tech player", streamer, techer],
  ])("does not call %s similar at the same level", (_, a, b) => {
    const x = read(a, 6);
    const y = read(b, 6);
    expect(skillSimilarity(x.index, y.index).similar).toBe(false);
    expect(subSkillSimilarity(x.subs, y.subs).similar).toBe(false);
  });

  it("calls two near-identical players similar", () => {
    const x = read(aimer, 6);
    const y = read({ ...aimer, jumps: 1.32, streams: 0.76 }, 6);
    expect(skillSimilarity(x.index, y.index).similar).toBe(true);
    expect(subSkillSimilarity(x.subs, y.subs).similar).toBe(true);
  });

  it("drops overall level: the same shape at 6 and 8 stars is similar", () => {
    expect(skillSimilarity(read(aimer, 6).index, read(aimer, 8).index).similar).toBe(true);
  });

  it("shows strengths against the player's own mean", () => {
    const shape = skillShape(read(aimer, 6).index);
    expect(shape.aim).toBeGreaterThan(0);
    expect(shape.tapping).toBeLessThan(0);
    const subs = subSkillShape(read(streamer, 6).subs);
    expect(subs["tapping.streams"]).toBeGreaterThan(subs["aim.jumps"] ?? 0);
  });

  it("needs MIN_SHARED shared reads and calls two flat shapes similar", () => {
    expect(similarity({ a: 50, b: 60 }, { a: 50, b: 60 })).toMatchObject({
      shared: 2,
      distance: null,
      similar: false,
    });
    const flat = similarity({ a: 50, b: 51, c: 50 }, { a: 70, b: 70, c: 71 });
    expect(flat).toMatchObject({ shared: 3, similar: true });
    const opposite = similarity({ a: 60, b: 40, c: 50 }, { a: 40, b: 60, c: 50 });
    expect(opposite.correlation).toBeCloseTo(-1);
    expect(opposite.similar).toBe(false);
    expect(shapeOf({ a: 60, b: 40, c: null })).toEqual({ a: 10, b: -10 });
  });
});
