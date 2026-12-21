/**
 * @file src/osu-file.ts
 * @desc A small .osu reader for the tag features: difficulty settings, timing points and hit
 *       objects (circles, sliders, spinners), sorted by time. Pure text in, plain data out; it
 *       never throws, it skips lines it cannot read.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

/** One timing point: its time, beat length (or negative SV) and whether it is uninherited. */
export type TimingPoint = { time: number; beatLength: number; uninherited: boolean };

/** One hit object. Sliders carry their curve, anchors, end point, slides and pixel length. */
export type HitObject = {
  x: number;
  y: number;
  time: number;
  newCombo: boolean;
  kind: "circle" | "slider" | "spinner";
  curve?: string;
  anchors?: number;
  endX?: number;
  endY?: number;
  slides?: number;
  length?: number;
};

/** A parsed .osu file. */
export type OsuFile = {
  difficulty: Record<string, number>;
  timing: TimingPoint[];
  objects: HitObject[];
};

const num = (v: string | undefined): number => (v === undefined ? Number.NaN : Number(v.trim()));

const sliderOf = (p: readonly string[], base: HitObject): HitObject => {
  const points = (p[5] ?? "").split("|");
  const last = (points.at(-1) ?? "").split(":");
  const ex = num(last[0]);
  const ey = num(last[1]);
  const ok = Number.isFinite(ex) && Number.isFinite(ey);
  return {
    ...base,
    kind: "slider",
    curve: points[0] ?? "B",
    anchors: points.length - 1,
    endX: ok ? ex : base.x,
    endY: ok ? ey : base.y,
    slides: Math.trunc(num(p[6])) || 1,
    length: Number.isFinite(num(p[7])) ? num(p[7]) : 0,
  };
};

const objectOf = (line: string): HitObject | null => {
  const p = line.split(",");
  const [x, y, time, flags] = [num(p[0]), num(p[1]), num(p[2]), Math.trunc(num(p[3]))];
  if (![x, y, time, flags].every(Number.isFinite)) return null;
  const base: HitObject = { x, y, time, newCombo: (flags & 4) !== 0, kind: "circle" };
  if (flags & 1) return base;
  if (flags & 2 && p.length > 7) return sliderOf(p, base);
  if (flags & 8) return { ...base, kind: "spinner" };
  return null;
};

const timingOf = (line: string): TimingPoint | null => {
  const p = line.split(",");
  if (p.length < 2) return null;
  const time = num(p[0]);
  const beatLength = num(p[1]);
  if (!Number.isFinite(time) || !Number.isFinite(beatLength)) return null;
  return { time, beatLength, uninherited: p.length < 7 || p[6]?.trim() === "1" };
};

/**
 * @function parseOsuFile
 * @param text {string} a .osu file's text
 * @returns {OsuFile} its difficulty settings, timing points (by time, red lines first on a tie)
 *          and hit objects (by time)
 */
export const parseOsuFile = (text: string): OsuFile => {
  const difficulty: Record<string, number> = {};
  const timing: TimingPoint[] = [];
  const objects: HitObject[] = [];
  let section = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    if (line.startsWith("[") && line.endsWith("]")) {
      section = line.slice(1, -1);
      continue;
    }
    if (section === "Difficulty") {
      const at = line.indexOf(":");
      const value = num(line.slice(at + 1));
      if (at > 0 && Number.isFinite(value)) difficulty[line.slice(0, at).trim()] = value;
    } else if (section === "TimingPoints") {
      const point = timingOf(line);
      if (point) timing.push(point);
    } else if (section === "HitObjects") {
      const object = objectOf(line);
      if (object) objects.push(object);
    }
  }
  timing.sort((a, b) => a.time - b.time || Number(b.uninherited) - Number(a.uninherited));
  objects.sort((a, b) => a.time - b.time);
  return { difficulty, timing, objects };
};
