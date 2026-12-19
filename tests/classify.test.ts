/**
 * @file tests/classify.test.ts
 * @desc Map skill classes: each primary, the mixed and slider-heavy fallbacks, shares.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Sat Dec 19, 2026
 */

import { describe, expect, it } from "vitest";
import { classifyMap, type MapShape, SKILLS } from "../src/index.js";
import { map, shape } from "./fixtures.js";

describe("classifyMap", () => {
  it.each([
    ["aim", map({ aim: 4.5 }), undefined],
    ["tapping", map({ speed: 4.2 }), undefined],
    ["reading", map({ ar: 10.7, aim: 2.6 }), undefined],
    ["precision", map({ cs: 5.5 }), undefined],
    ["alt", map({ aim: 2.6, speed: 2.6 }), shape({ spacedStreamShare: 0.3, cutStreamShare: 0.3 })],
    ["tech", map({ aim: 2.6, speed: 2.6 }), shape({ rhythmChange: 0.5, snapMix: 0.4 })],
  ] as [string, ReturnType<typeof map>, MapShape | undefined][])(
    "finds %s maps",
    (primary, m, s) => {
      expect(classifyMap(m, [], s).primary).toBe(primary);
    },
  );

  it("calls a balanced map mixed and names the leading skill", () => {
    const c = classifyMap(map({ aim: 3.5, speed: 3.5 }));
    expect(c.primary).toBe("mixed");
    expect(c.secondary).not.toBeNull();
  });

  it("calls a slider-heavy aim map tech", () => {
    expect(classifyMap(map({ aim: 4.5, sliderFactor: 0.7 })).primary).toBe("tech");
  });

  it("counts HD as reading", () => {
    const m = map({ ar: 10.3, aim: 2.6 });
    expect(classifyMap(m, ["HD"]).shares.reading).toBeGreaterThan(classifyMap(m).shares.reading);
  });

  it("has shares summing to 1, or all 0 when nothing stands out", () => {
    const c = classifyMap(map({ aim: 4.5 }));
    expect(SKILLS.reduce((n, s) => n + c.shares[s], 0)).toBeCloseTo(1);
    const flat = classifyMap(map({ aim: 0, speed: 0, ar: 0, cs: 0, stars: 6 }));
    expect(flat.primary).toBe("mixed");
    expect(Object.values(flat.shares).every((v) => v === 0)).toBe(true);
  });
});
