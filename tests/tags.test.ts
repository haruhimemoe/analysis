/**
 * @file tests/tags.test.ts
 * @desc Map tags: the shipped models score features exactly as the lab's sklearn models did
 *       (logistic and trees), thresholds sit at FOCUS_MIN after tagFocus, and tags drive the
 *       sub-skill reads and the alt, tech and precision gates.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

import { describe, expect, it } from "vitest";
import {
  classifyMap,
  demand,
  FOCUS_MIN,
  hasTag,
  type MapTags,
  mapTags,
  subDemand,
  TAG_IDS,
  TAG_THRESHOLDS,
  tagFocus,
  tagsFromFeatures,
} from "../src/index.js";
import { map, shape } from "./fixtures.js";
import parity from "./tag-parity.json" with { type: "json" };

const SOURCE: Record<string, string> = {
  jumps: "skillset/jumps",
  streams: "skillset/streams",
  tech: "skillset/tech",
  spacedStreams: "streams/spaced streams",
  sliderTech: "tech/slider tech",
  stamina: "streams/stamina",
  alt: "skillset/alt",
  precision: "skillset/precision",
  bursts: "streams/bursts",
  flowAim: "streams/flow aim",
  sharpJumps: "jumps/sharp",
};

const none = Object.fromEntries(TAG_IDS.map((t) => [t, 0])) as MapTags;
const over = (tag: keyof MapTags) => Math.min(1, TAG_THRESHOLDS[tag] + 0.01);

describe("tagsFromFeatures", () => {
  it("matches the lab's sklearn scores on real maps", () => {
    for (const row of parity as {
      features: Record<string, number>;
      expected: Record<string, number>;
    }[]) {
      const tags = tagsFromFeatures(row.features);
      for (const tag of TAG_IDS)
        expect(tags[tag]).toBeCloseTo(row.expected[SOURCE[tag] ?? ""] ?? -1, 4);
    }
  });

  it("scores a file with no objects without throwing", () => {
    const tags = mapTags("osu file format v14\n[Difficulty]\nCircleSize:4\n");
    for (const tag of TAG_IDS) expect(tags[tag]).toBeGreaterThanOrEqual(0);
  });
});

describe("tagFocus", () => {
  it("puts each tag's threshold at FOCUS_MIN", () => {
    for (const tag of TAG_IDS) {
      expect(tagFocus(tag, TAG_THRESHOLDS[tag])).toBeCloseTo(FOCUS_MIN);
      expect(tagFocus(tag, 0)).toBe(0);
      expect(tagFocus(tag, 1)).toBe(1);
      expect(tagFocus(tag, Number.NaN)).toBe(0);
    }
    expect(hasTag({ alt: over("alt") }, "alt")).toBe(true);
    expect(hasTag({}, "alt")).toBe(false);
  });
});

describe("tags in a shape", () => {
  const streamMap = map({ lengthSec: 200 });

  it("read tagged sub-skills from their tag, not the shares", () => {
    const tagged = shape({ jumpShare: 0.9, tags: { ...none, streams: over("streams") } });
    const d = subDemand(streamMap, tagged);
    expect(d["aim.jumps"]).toBe(0);
    expect(d["tapping.streams"]).toBeGreaterThan(0);
  });

  it("still need a long map for stamina", () => {
    const tags = { ...none, stamina: 1 };
    expect(subDemand(map({ lengthSec: 30 }), shape({ tags }))["tapping.stamina"]).toBe(0);
    expect(subDemand(streamMap, shape({ tags }))["tapping.stamina"]).toBeGreaterThan(0);
  });

  it("gate alt, tech and precision on their own tag", () => {
    const off = demand(streamMap, [], shape({ spacedStreamShare: 1, tags: none }));
    expect(off.alt).toBe(0);
    expect(off.precision).toBe(0);
    const on = demand(
      streamMap,
      [],
      shape({
        tags: { ...none, alt: over("alt"), tech: over("tech"), precision: over("precision") },
      }),
    );
    expect(on.alt).toBeGreaterThan(0);
    expect(on.tech).toBeGreaterThan(0);
    expect(on.precision).toBeGreaterThan(0);
    // without tags, precision is never gated (0.3.0 behaviour)
    expect(demand(streamMap, [], shape()).precision).toBeGreaterThan(0);
  });

  it("classify a precision-tagged map as precision", () => {
    const c = classifyMap(map(), [], shape({ tags: { ...none, precision: 1 } }));
    expect(c.primary).toBe("precision");
  });
});
