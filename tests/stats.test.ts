/**
 * @file tests/stats.test.ts
 * @desc Quantiles, outlier fences and typical values.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import { describe, expect, it } from "vitest";
import { quantile, typical } from "../src/stats.js";

const flat = (values: number[]) => values.map((value) => ({ value, weight: 1 }));

describe("quantile", () => {
  it("interpolates and clamps", () => {
    expect(quantile([], 0.5)).toBe(0);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3], 2)).toBe(3);
    expect(quantile([7], 0.25)).toBe(7);
  });
});

describe("typical", () => {
  it("drops a pop-off and a bad day", () => {
    const t = typical(flat([3, 3.1, 2.9, 3, 3.05, 6, 0.5]), 20);
    expect(t.outliers).toBe(2);
    expect(t.kept).toBe(5);
    expect(t.value).toBeCloseTo(3.01);
    expect(t.spread).toBeGreaterThan(0);
  });

  it("keeps everything under four values and weighs by recency", () => {
    const t = typical(
      [
        { value: 6, weight: 1 },
        { value: 3, weight: 3 },
      ],
      20,
    );
    expect(t).toEqual({ value: 3.75, kept: 2, outliers: 0, spread: 0 });
  });

  it("averages only the best `top` and is 0 with no weight", () => {
    expect(typical(flat([1, 2, 3, 4]), 2).value).toBe(3.5);
    expect(typical([{ value: 2, weight: 0 }], 5).value).toBe(0);
  });
});
