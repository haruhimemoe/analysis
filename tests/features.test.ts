/**
 * @file tests/features.test.ts
 * @desc The .osu reader and hand features: streams, jumps and sliders read as such, slider ends
 *       set the next spacing, bad lines are skipped, and tiny maps get only their settings.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

import { describe, expect, it } from "vitest";
import { osuFeatures, parseOsuFile } from "../src/index.js";

const BEAT = 500; // 120 BPM
const file = (objects: string[], extra = "") =>
  [
    "osu file format v14",
    "[Difficulty]",
    "CircleSize:4",
    "OverallDifficulty:8",
    "ApproachRate:9",
    "SliderMultiplier:1.4",
    "[TimingPoints]",
    `0,${BEAT},4,2,0,50,1,0`,
    extra,
    "[HitObjects]",
    ...objects,
  ].join("\n");
const circles = (n: number, gap: number, at: (i: number) => [number, number]) =>
  Array.from({ length: n }, (_, i) => {
    const [x, y] = at(i);
    return `${x},${y},${1000 + i * gap},1,0`;
  });

describe("parseOsuFile", () => {
  it("reads settings, timing and objects and skips junk", () => {
    const f = parseOsuFile(
      file(
        ["x,y,z,1,0", "100,100,2000,2,0,B|200:100,1,100", "256,192,3000,12,0,4000", "1,1,500,1,0"],
        "100,-50,4,2,0,50,0,0",
      ),
    );
    expect(f.difficulty.CircleSize).toBe(4);
    expect(f.timing.map((t) => t.uninherited)).toEqual([true, false]);
    expect(f.objects.map((o) => o.kind)).toEqual(["circle", "slider", "spinner"]);
    expect(f.objects[1]).toMatchObject({ endX: 200, endY: 100, slides: 1, length: 100 });
  });
});

describe("osuFeatures", () => {
  it("gives tiny maps only their settings", () => {
    const f = osuFeatures(file(circles(5, BEAT, () => [0, 0])));
    expect(f).toEqual({ cs: 4, ar: 9, od: 8, hp: 5, radius: 54.4 - 4.48 * 4 });
  });

  it("reads a 1/4 stream as one long run", () => {
    const f = osuFeatures(file(circles(64, BEAT / 4, (i) => [100 + (i % 8) * 20, 192])));
    expect(f.bpm).toBe(120);
    expect(f.run_max).toBe(64);
    expect(f.stream_obj_share).toBe(1);
    expect(f.snap_1_4).toBe(1);
    expect(f.jump_share).toBe(0);
  });

  it("reads 1/2 back-and-forth jumps as sharp jumps", () => {
    const f = osuFeatures(file(circles(40, BEAT / 2, (i) => (i % 2 ? [450, 300] : [50, 80]))));
    expect(f.jump_share).toBe(1);
    expect(f.jump_sharp).toBe(1);
    expect(f.stream_obj_share).toBe(0);
    expect(f.ang_0).toBe(1);
  });

  it("measures spacing from a slider's end", () => {
    const objs = Array.from({ length: 20 }, (_, i) =>
      i % 2 ? `300,100,${1000 + i * BEAT},1,0` : `100,100,${1000 + i * BEAT},2,0,L|300:100,1,200`,
    );
    const f = osuFeatures(file(objs));
    expect(f.slider_share).toBe(0.5);
    expect(f.sl_linear).toBe(1);
    expect(f.stack_share).toBeGreaterThan(0.4);
  });
});
