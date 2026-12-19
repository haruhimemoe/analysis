/**
 * @file src/shape.ts
 * @desc A map's shape: how its hit objects are laid out (jumps, flow, sliders, angles, runs,
 *       rhythm), read from the .osu file before the clock rate. Callers parse it; this package
 *       only uses it to split skills into sub-skills.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Sat Dec 19, 2026
 */

import { z } from "zod";

const share = z.number().min(0).max(1);

/** A map's shape. Shares are 0 to 1; longestRun is the longest chain of quick circles. */
export const MapShapeSchema = z.object({
  jumpShare: share,
  flowShare: share,
  sliderShare: share,
  sharpShare: share,
  burstShare: share,
  streamShare: share,
  deathShare: share,
  longestRun: z.number().int().nonnegative(),
  rhythmChange: share,
});

/** A map's shape. */
export type MapShape = z.infer<typeof MapShapeSchema>;
