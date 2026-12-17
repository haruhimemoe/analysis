/**
 * @file tests/sample.test.ts
 * @desc Mod buckets, HD detection and the sample schema.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import { describe, expect, it } from "vitest";
import { bucketOf, hasHidden, SampleSchema } from "../src/index.js";
import { sample } from "./fixtures.js";

describe("bucketOf", () => {
  it.each([
    [[], "NM"],
    [["CL", "NF"], "NM"],
    [["hd"], "HD"],
    [["HR"], "HR"],
    [["HD", "HR"], "HDHR"],
    [["HD", "DT"], "DT"],
    [["NC"], "DT"],
    [["HT"], "HT"],
    [["DC", "HR"], "HT"],
    [["FL", "HD"], "FL"],
    [["EZ"], "EZ"],
  ] as const)("%j is %s", (mods, bucket) => {
    expect(bucketOf(mods)).toBe(bucket);
  });
});

describe("hasHidden", () => {
  it("finds HD in any case", () => {
    expect(hasHidden(["dt", "hd"])).toBe(true);
    expect(hasHidden(["DT"])).toBe(false);
  });
});

describe("SampleSchema", () => {
  it("parses a sample and rejects bad accuracy", () => {
    const s = sample();
    expect(SampleSchema.parse(s)).toEqual(s);
    expect(SampleSchema.safeParse({ ...s, accuracy: 1.2 }).success).toBe(false);
  });
});
