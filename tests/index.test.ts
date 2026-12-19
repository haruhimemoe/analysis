/**
 * @file tests/index.test.ts
 * @desc The skill index: usual stars, 0 to 100 per skill, one scale for two players, and the
 *       weakest skill.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import {
  profileIndex,
  profileIndexAt,
  type SkillIndex,
  skillIndex,
  usualStars,
  weakestSkill,
} from "../src/index.js";
import { profile } from "./fixtures.js";

const bucket = (count: number, stars: number) => ({
  count,
  stars,
  accuracy: 0.98,
  lastPlayed: "2026-12-01T00:00:00Z",
});

describe("usualStars", () => {
  it("takes the most played bucket, ties in NM, HD, HR, HDHR, DT order", () => {
    const p = profile();
    expect(usualStars({ ...p, buckets: { NM: bucket(3, 5), DT: bucket(9, 7) } })).toBe(7);
    expect(usualStars({ ...p, buckets: { DT: bucket(4, 7), HD: bucket(4, 5.5) } })).toBe(5.5);
  });

  it("ignores buckets outside the five and is null without them", () => {
    expect(usualStars({ ...profile(), buckets: { FL: bucket(20, 4) } })).toBeNull();
  });
});

describe("skillIndex", () => {
  it("is 50 at what maps of those stars ask, clamped to 0..100", () => {
    expect(skillIndex(3.12, "aim", 6)).toBe(50);
    expect(skillIndex(6.24, "aim", 6)).toBe(100);
    expect(skillIndex(30, "aim", 6)).toBe(100);
    expect(skillIndex(0, "aim", 6)).toBe(0);
    expect(skillIndex(-1, "aim", 6)).toBe(0);
  });
});

describe("profileIndex", () => {
  it("indexes every skill at the usual stars", () => {
    const index = profileIndex(profile({ stamina: 1.25 }));
    expect(index?.stars).toBe(6);
    expect(index?.skills.aim).toEqual({ index: 48, confidence: 1 });
    expect(index?.skills.stamina?.index).toBe(25);
  });

  it("measures stamina at its own long maps' stars when they sit below the usual stars", () => {
    const p = profile({ stamina: 1.25 });
    const dtFarmer = { ...p, skills: { ...p.skills, stamina: { ...p.skills.stamina, stars: 3 } } };
    // stamina 1.25 against 3 star maps (expected 1.248) reads as about even, not weak
    expect(profileIndex(dtFarmer)?.skills.stamina?.index).toBe(50);
  });

  it("nulls skills without a read and is null without usual stars", () => {
    const p = profile({ stamina: 0 });
    expect(profileIndex(p)?.skills.stamina).toBeNull();
    expect(profileIndex({ ...p, buckets: {} })).toBeNull();
  });

  it("puts two players on the first one's scale", () => {
    const second = profile({ aim: 3 }, 8);
    expect(profileIndexAt(second, 6).skills.aim?.index).toBe(48);
    expect(profileIndex(second)?.skills.aim?.index).toBe(36);
  });
});

describe("weakestSkill", () => {
  const index = (over: Partial<SkillIndex["skills"]>): SkillIndex => ({
    stars: 6,
    skills: {
      aim: { index: 60, confidence: 1 },
      speed: { index: 55, confidence: 1 },
      stamina: { index: 20, confidence: 0.2 },
      accuracy: { index: 55, confidence: 1 },
      reading: null,
      precision: { index: 70, confidence: 1 },
      ...over,
    },
  });

  it("picks the lowest confident index, ties in SKILLS order", () => {
    expect(weakestSkill(index({}), 0.5)).toBe("speed");
    expect(weakestSkill(index({}), 0.1)).toBe("stamina");
  });

  it("is null when nothing is confident enough", () => {
    expect(weakestSkill(index({}), 1.1)).toBeNull();
  });
});
