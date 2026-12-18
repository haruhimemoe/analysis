/**
 * @file src/frequency.ts
 * @desc When and what a player plays: a weekday by hour grid and plays per week in the
 *       player's time zone, mod bucket shares, star and length histograms and top mappers.
 * @author David @dvhsh (https://dvh.sh)
 * @created Fri Dec 18, 2026
 * @modified Fri Dec 18, 2026
 */

import { z } from "zod";
import { type Bucket, bucketOf } from "./sample.js";

/** One play: when, with which mods, how hard and long, by whom. */
export const PlayTimeSchema = z.object({
  playedAt: z.string().min(1),
  mods: z.array(z.string().min(1).max(4)),
  stars: z.number().nonnegative(),
  lengthSec: z.number().nonnegative(),
  mapper: z.string().optional(),
  beatmapId: z.number().int().positive(),
});

/** A player's plays. */
export type PlayTimes = z.infer<typeof PlayTimeSchema>[];

/** A histogram bin, from inclusive, to exclusive. */
export type Bin = { from: number; to: number; count: number };

/** Play frequency. */
export type Frequency = {
  byWeekdayHour: number[][];
  perWeek: { weekStart: string; plays: number }[];
  modShare: Partial<Record<Bucket, number>>;
  stars: Bin[];
  lengths: Bin[];
  mappers: { name: string; plays: number }[];
};

/** Options for playFrequency. */
export type FrequencyOptions = { timeZone: string; now: Date; weeks?: number };

const DAY = 86_400_000;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Local = { day: number; weekday: number; hour: number };

const localOf = (format: Intl.DateTimeFormat, ms: number): Local => {
  const parts = Object.fromEntries(format.formatToParts(ms).map((p) => [p.type, p.value]));
  const day = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / DAY;
  return {
    day,
    weekday: WEEKDAYS.indexOf(parts.weekday ?? ""),
    hour: Number(parts.hour) % 24,
  };
};

/** Days since 1970-01-01 to YYYY-MM-DD (Howard Hinnant's civil_from_days). */
const isoDay = (days: number): string => {
  const z0 = days + 719_468;
  const era = Math.floor(z0 / 146_097);
  const doe = z0 - era * 146_097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36_524) - Math.floor(doe / 146_096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

const histogram = (values: number[], width: number): Bin[] => {
  if (values.length === 0) return [];
  const count = Math.floor(Math.max(...values) / width) + 1;
  const bins = Array.from({ length: count }, (_, i) => ({
    from: i * width,
    to: (i + 1) * width,
    count: 0,
  }));
  for (const v of values) {
    const bin = bins[Math.floor(v / width)];
    if (bin) bin.count++;
  }
  return bins;
};

/**
 * @function playFrequency
 * @param plays {PlayTimes} the plays; ones with an unreadable playedAt are skipped
 * @param options {FrequencyOptions} timeZone (IANA) for the grid and weeks; now; weeks
 *        (default 26), how many weeks perWeek covers, ending with now's week
 * @returns {Frequency} byWeekdayHour [7][24] with Monday first; perWeek oldest first with
 *          empty weeks as 0 (only the window); the rest over every play
 */
export const playFrequency = (plays: PlayTimes, options: FrequencyOptions): Frequency => {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: options.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  });
  const weeks = Math.max(1, Math.floor(options.weeks ?? 26));
  const today = localOf(format, options.now.getTime());
  const lastWeek = today.day - today.weekday;
  const firstWeek = lastWeek - (weeks - 1) * 7;
  const perWeek = Array.from({ length: weeks }, (_, i) => ({
    weekStart: isoDay(firstWeek + i * 7),
    plays: 0,
  }));
  const byWeekdayHour = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  const buckets: Partial<Record<Bucket, number>> = {};
  const mappers = new Map<string, number>();
  const valid = plays.filter((p) => Number.isFinite(Date.parse(p.playedAt)));
  for (const play of valid) {
    const local = localOf(format, Date.parse(play.playedAt));
    const row = byWeekdayHour[local.weekday];
    if (row) row[local.hour] = (row[local.hour] ?? 0) + 1;
    const week = perWeek[(local.day - local.weekday - firstWeek) / 7];
    if (week) week.plays++;
    const bucket = bucketOf(play.mods);
    buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    if (play.mapper) mappers.set(play.mapper, (mappers.get(play.mapper) ?? 0) + 1);
  }
  const modShare: Partial<Record<Bucket, number>> = {};
  for (const [bucket, n] of Object.entries(buckets) as [Bucket, number][])
    modShare[bucket] = n / valid.length;
  return {
    byWeekdayHour,
    perWeek,
    modShare,
    stars: histogram(
      valid.map((p) => p.stars),
      0.5,
    ),
    lengths: histogram(
      valid.map((p) => p.lengthSec),
      60,
    ),
    mappers: [...mappers]
      .map(([name, n]) => ({ name, plays: n }))
      .sort((a, b) => b.plays - a.plays || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .slice(0, 10),
  };
};
