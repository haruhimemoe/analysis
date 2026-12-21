/**
 * @file src/features.ts
 * @desc Hand features of a .osu file (osu!standard, before mods) for the tag models: timing and
 *       SV, sliders, snaps, angles, jumps, streams and runs, overlaps, how many objects show at
 *       once, rhythm, and rolling density. Every feature is a plain number; a feature a map has
 *       no data for is left out and reads as 0. Ported from the skillset lab, which trained the
 *       models in tag-models.json on these exact numbers.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

import { ahead, mainBpm, mean, pct, runsOf, share, std, timingAt } from "./feature-math.js";
import { type HitObject, parseOsuFile, type TimingPoint } from "./osu-file.js";

/** Hand features by name. */
export type Features = Record<string, number>;

const sliderFeatures = (
  sl: readonly HitObject[],
  tps: readonly TimingPoint[],
  r: number,
  multiplier: number,
) => {
  if (!sl.length) return {};
  const sv = timingAt(
    tps,
    sl.map((o) => o.time),
  ).map(([, s]) => s);
  const anchors = sl.map((o) => o.anchors ?? 0);
  const lengths = sl.map((o) => o.length ?? 0);
  const curve = (c: string) => share(sl.map((o) => o.curve === c));
  return {
    sl_bezier: curve("B"),
    sl_perfect: curve("P"),
    sl_linear: curve("L"),
    sl_anchors: mean(anchors),
    sl_anchors_p90: pct(anchors, 90),
    sl_repeat: share(sl.map((o) => (o.slides ?? 1) > 1)),
    sl_len_r: mean(lengths) / r,
    sl_len_p90_r: pct(lengths, 90) / r,
    sl_sv_std: std(sv),
    sl_sv_mean: mean(sv) * multiplier,
  };
};

const streamFeatures = (st: boolean[], d: number[], frac: number[], n: number, dur: number) => {
  const runs = runsOf(st);
  const ds = d.filter((_, i) => st[i]);
  const F: Features = {
    stream_obj_share: runs.reduce((a, b) => a + b, 0) / n,
    runs_per_min: (runs.length / dur) * 60,
    run_mean: mean(runs),
    run_max: Math.max(0, ...runs),
    stream_d_mean: mean(ds),
    stream_d_p90: ds.length ? pct(ds, 90) : 0,
    stream_spaced: share(ds.map((x) => x > 1.2)),
  };
  for (const [lo, hi] of [
    [3, 5],
    [5, 9],
    [9, 17],
    [17, 33],
    [33, 10000],
  ] as const) {
    F[`runs_${lo}_${hi}`] = runs.filter((x) => x >= lo && x < hi).reduce((a, b) => a + b, 0) / n;
  }
  if (ds.length > 2)
    F.stream_d_jumpiness = share(ds.slice(1).map((x, i) => Math.abs(x - (ds[i] ?? 0)) > 1));
  let cuts = 0;
  for (let k = 0; k + 2 < st.length; k++) {
    if (st[k] && !st[k + 1] && st[k + 2] && (frac[k + 1] ?? 1) < 0.6) cuts++;
  }
  F.cut_per_min = (cuts / dur) * 60;
  return F;
};

/**
 * @function osuFeatures
 * @param text {string} a .osu file's text (osu!standard)
 * @returns {Features} its hand features; maps under 10 objects get only their settings
 */
export const osuFeatures = (text: string): Features => {
  const { difficulty: diff, timing: tps, objects } = parseOsuFile(text);
  const cs = diff.CircleSize ?? 4;
  const od = diff.OverallDifficulty ?? 5;
  const ar = diff.ApproachRate ?? od;
  const r = 54.4 - 4.48 * cs;
  const objs = objects.filter((o) => o.kind !== "spinner");
  const n = objs.length;
  const t = objs.map((o) => o.time);
  const F: Features = { cs, ar, od, hp: diff.HPDrainRate ?? 5, radius: r };
  if (n < 10) return F;
  const dur = Math.max(1, ((t.at(-1) ?? 0) - (t[0] ?? 0)) / 1000);
  const sl = objs.filter((o) => o.kind === "slider");
  const red = tps.filter((p) => p.uninherited && p.beatLength > 0).map((p) => p.beatLength);
  const svs = tps
    .filter((p) => !p.uninherited && p.beatLength < 0)
    .map((p) => Math.min(10, -100 / p.beatLength));
  Object.assign(F, {
    bpm: mainBpm(tps, t[0] ?? 0, t.at(-1) ?? 0),
    n_obj: n,
    density: n / dur,
    slider_share: sl.length / n,
    n_red: red.length,
    bpm_changes: new Set(red.map((b) => Math.round(60000 / b))).size,
    n_green: svs.length,
    sv_std: std(svs),
    sv_distinct: new Set(svs.map((s) => Math.round(s * 100))).size,
    ...sliderFeatures(sl, tps, r, diff.SliderMultiplier ?? 1.4),
  });
  const beat = timingAt(tps, t).map(([b]) => b);
  const endOf = (o: HitObject) =>
    o.kind === "slider" && (o.slides ?? 1) % 2 === 1 ? [o.endX ?? o.x, o.endY ?? o.y] : [o.x, o.y];
  const ends = objs.map(endOf);
  const dt: number[] = [];
  const d: number[] = [];
  const frac: number[] = [];
  for (let i = 1; i < n; i++) {
    const [a, b] = [objs[i - 1] as HitObject, objs[i] as HitObject];
    const [ex, ey] = ends[i - 1] as number[];
    dt.push(Math.max(1, b.time - a.time));
    d.push(Math.hypot(b.x - (ex ?? 0), b.y - (ey ?? 0)) / r);
    frac.push((dt[i - 1] ?? 1) / (beat[i] ?? 500));
  }
  for (const [k, v] of [
    ["1", 1],
    ["2", 1 / 2],
    ["3", 1 / 3],
    ["4", 1 / 4],
    ["6", 1 / 6],
    ["8", 1 / 8],
  ] as const) {
    F[`snap_1_${k}`] = share(frac.map((f) => Math.abs(f - v) < 0.04 * v + 0.01));
  }
  F.snap_long = share(frac.map((f) => f > 1.05));
  // Angle at each middle object: 180 is a straight line, 0 is back and forth. null when stacked.
  const ang: (number | null)[] = [];
  for (let k = 0; k + 2 < n; k++) {
    const [a, b, c] = [objs[k], objs[k + 1], objs[k + 2]] as [HitObject, HitObject, HitObject];
    const [x1, y1, x2, y2] = [b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y];
    const norm = Math.hypot(x1, y1) * Math.hypot(x2, y2);
    const cos = Math.min(1, Math.max(-1, -(x1 * x2 + y1 * y2) / norm));
    ang.push(norm > 1e-6 ? (Math.acos(cos) * 180) / Math.PI : null);
  }
  const angles = ang.filter((a): a is number => a !== null);
  for (let i = 0; i < 6; i++) {
    F[`ang_${i}`] = angles.length
      ? share(angles.map((a) => Math.min(5, Math.floor(a / 30)) === i))
      : 0;
  }
  const jm = frac.map((f) => f > 0.4 && f < 0.6);
  const dj = d.filter((_, i) => jm[i]);
  F.jump_share = share(jm.map((j, i) => j && (d[i] ?? 0) > 2));
  F.jump_d_p10 = dj.length ? pct(dj, 10) : 0;
  F.jump_d_p50 = dj.length ? pct(dj, 50) : 0;
  F.jump_d_p90 = dj.length ? pct(dj, 90) : 0;
  F.jump_wide = share(dj.map((x) => x > 5));
  if (jm.slice(1).some(Boolean)) {
    const aj = ang.filter((a, k): a is number => a !== null && Boolean(jm[k] && jm[k + 1]));
    F.jump_sharp = share(aj.map((a) => a < 60));
  }
  const vel = d.map((x, i) => (x * r) / (dt[i] ?? 1));
  F.vel_p90 = pct(vel, 90);
  F.vel_p99 = pct(vel, 99);
  F.speed_p90 = pct(
    dt.map((x) => 1000 / x),
    90,
  );
  const st = frac.map((f) => f < 0.3);
  Object.assign(F, streamFeatures(st, d, frac, n, dur));
  F.overlap_nonstream = share(d.map((x, i) => x < 1 && !st[i]));
  F.stack_share = share(d.map((x) => x < 0.1));
  const pre = ar < 5 ? 1800 - 120 * ar : 1950 - 150 * ar;
  const vis = ahead(t, pre);
  F.visible_mean = mean(vis);
  F.visible_p90 = pct(vis, 90);
  F.nc_per_obj = share(objs.map((o) => o.newCombo));
  const q = frac.map((f) => Math.round(f * 12));
  F.rhythm_change = share(q.slice(1).map((v, i) => v !== q[i]));
  const counts = new Map<number, number>();
  for (const v of q) counts.set(v, (counts.get(v) ?? 0) + 1);
  F.rhythm_entropy = -[...counts.values()].reduce(
    (s, c) => s + (c / q.length) * Math.log(c / q.length),
    0,
  );
  F.peak_density = pct(ahead(t, 4000), 95) / 4;
  F.aim_strain = mean([...vel].sort((a, b) => b - a).slice(0, Math.max(1, Math.floor(n / 10))));
  const flow = ang.filter((a, k): a is number => a !== null && Boolean(st[k + 1]));
  F.flow_share = share(flow.map((a) => a > 120));
  return F;
};
