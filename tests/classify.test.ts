/**
 * @file tests/classify.test.ts
 * @desc Map skill classes: each primary, the tech fallbacks, shares.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { describe, expect, it } from "vitest";
import { classifyMap, SKILLS } from "../src/index.js";
import { map } from "./fixtures.js";

describe("classifyMap", () => {
  it.each([
    ["aim", map({ aim: 4.5 })],
    ["speed", map({ speed: 4.2, speedNoteCount: 500 })],
    ["stamina", map({ speed: 4.2, speedNoteCount: 1500 })],
    ["accuracy", map({ od: 10.5, aim: 2.6 })],
    ["reading", map({ ar: 10.7, aim: 2.6, od: 8 })],
    ["precision", map({ cs: 5.5 })],
  ] as const)("finds %s maps", (primary, m) => {
    expect(classifyMap(m).primary).toBe(primary);
  });

  it("calls a balanced map tech and names the leading skill", () => {
    const c = classifyMap(map());
    expect(c.primary).toBe("tech");
    expect(c.secondary).not.toBeNull();
  });

  it("calls a slider-heavy aim map tech", () => {
    expect(classifyMap(map({ aim: 4.5, sliderFactor: 0.7 })).primary).toBe("tech");
  });

  it("counts HD as reading", () => {
    const m = map({ ar: 10.3, aim: 2.6, od: 8 });
    expect(classifyMap(m, ["HD"]).shares.reading).toBeGreaterThan(classifyMap(m).shares.reading);
  });

  it("has shares summing to 1, or all 0 when nothing stands out", () => {
    const c = classifyMap(map({ aim: 4.5 }));
    expect(SKILLS.reduce((n, s) => n + c.shares[s], 0)).toBeCloseTo(1);
    const flat = classifyMap(
      map({ aim: 0, speed: 0, od: 0, ar: 0, cs: 0, speedNoteCount: 0, stars: 6 }),
    );
    expect(flat.primary).toBe("tech");
    expect(Object.values(flat.shares).every((v) => v === 0)).toBe(true);
  });
});
