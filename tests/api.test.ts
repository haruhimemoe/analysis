/**
 * @file tests/api.test.ts
 * @desc The public surface (an added or removed export is a semver question), and that src/
 *       stays peer-only, browser-safe, headed and small.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Mon Dec 21, 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as root from "../src/index.js";

const API = [
  "DraftStepSchema",
  "EVEN",
  "MAP_CATEGORIES",
  "MIN_SHARE",
  "MIX_MARGIN",
  "PlayTimeSchema",
  "assignPlayers",
  "classifyMap",
  "compareProfiles",
  "draftAdvice",
  "edgeOf",
  "playFrequency",
  "skillDrivers",
  "skillTrend",
  "teamLoad",
  "teamProfile",
  "AdjustmentsSchema",
  "BUCKETS",
  "CLAIMS",
  "MapDemandSchema",
  "RangeSchema",
  "SKILLS",
  "SOURCES",
  "SampleSchema",
  "VERDICTS",
  "accuracyShown",
  "bucketOf",
  "buildProfile",
  "demand",
  "execution",
  "fail",
  "fitMap",
  "fitPool",
  "hasHidden",
  "judge",
  "ok",
  "practicePlan",
  "shown",
  "INDEX_MID",
  "MIN_SUB_SAMPLES",
  "MapShapeSchema",
  "STAMINA_MIN_SECONDS",
  "SUB_SKILLS",
  "SUB_SKILL_IDS",
  "buildSubSkills",
  "countsForStamina",
  "expectedAt",
  "parentOf",
  "profileIndex",
  "profileIndexAt",
  "skillIndex",
  "subDemand",
  "subShares",
  "usualStars",
  "weakestSkill",
  "FLAT",
  "FOCUS_MIN",
  "MIN_SHARED",
  "SIMILAR_CORRELATION",
  "SIMILAR_DISTANCE",
  "SKILL_TIERS",
  "TIERS",
  "baseDemand",
  "performance",
  "shapeOf",
  "similarity",
  "skillFocus",
  "skillShape",
  "skillSimilarity",
  "subFocus",
  "subSkillShape",
  "subSkillSimilarity",
  "tierOf",
  "gateFocus",
  "hasTag",
  "isSuggestion",
  "mapTags",
  "osuFeatures",
  "parseOsuFile",
  "SUB_SKILL_TRUST",
  "TAG_IDS",
  "TAG_THRESHOLDS",
  "TAG_TRUST",
  "tagFocus",
  "tagsFromFeatures",
];

const files = readdirSync("src")
  .filter((f) => f.endsWith(".ts"))
  .map((f) => [f, readFileSync(join("src", f), "utf8")] as const);

describe("public API", () => {
  it("exports exactly the pinned names", () => {
    expect(Object.keys(root).sort()).toEqual([...API].sort());
  });
});

describe("src/", () => {
  it.each(files)("%s imports only zod and itself", (_, text) => {
    for (const [, from] of text.matchAll(/from "([^"]+)"/g)) {
      expect(from === "zod" || /^\.\/[\w-]+\.js(on)?$/.test(from ?? "")).toBe(true);
    }
  });

  it.each(files)("%s has no clock, randomness or Node APIs", (_, text) => {
    expect(text).not.toMatch(/Date\.now|new Date\(|Math\.random|node:|process\./);
  });

  it.each(files)("%s is headed and under 250 lines", (name, text) => {
    expect(text.startsWith(`/**\n * @file src/${name}\n`)).toBe(true);
    expect(text).toMatch(/@modified /);
    expect(text.split("\n").length).toBeLessThan(250);
  });
});
