/**
 * @file src/shape.ts
 * @desc A map's shape: how its hit objects are laid out (jumps, flow, sliders, angles, runs,
 *       rhythm, snaps), read from the .osu file before the clock rate. Callers parse it; this
 *       package uses it for sub-skills and for the alt and tech skills.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Mon Dec 21, 2026
 */

import { z } from "zod";
import { TAG_IDS } from "./tags.js";

const share = z.number().min(0).max(1);

/**
 * A map's shape. Shares are 0 to 1 of the map's objects; longestRun is the longest chain of
 * quick circles. The four fields added in 0.3.0 are optional and read as 0 when missing:
 * - spacedStreamShare: stream and burst notes whose spacing is over a circle's radius, the
 *   ones you cannot tap with one finger dragging the cursor (alt).
 * - cutStreamShare: stream notes in runs broken by a gap or a rhythm cut, so the next run
 *   starts on the other finger (alt).
 * - oddBurstShare: notes in bursts of an odd count (3, 5, 7), which flip the lead finger (alt).
 * - snapMix: notes on a snap divisor other than the map's main one, like 1/3 or 1/6 in a 1/4
 *   map (tech).
 * Since 0.4.0, `tags` carries the map's tag confidences (mapTags on its .osu file). When it is
 * there, sub-skills and the alt, tech and precision gates read the tags instead of the shares.
 * deathShare is optional and unused (deathstreams are no longer a sub-skill).
 */
export const MapShapeSchema = z.object({
  jumpShare: share,
  flowShare: share,
  sliderShare: share,
  sharpShare: share,
  burstShare: share,
  streamShare: share,
  deathShare: share.optional(),
  longestRun: z.number().int().nonnegative(),
  rhythmChange: share,
  spacedStreamShare: share.optional(),
  cutStreamShare: share.optional(),
  oddBurstShare: share.optional(),
  snapMix: share.optional(),
  tags: z.partialRecord(z.enum(TAG_IDS), share).optional(),
});

/** A map's shape. */
export type MapShape = z.infer<typeof MapShapeSchema>;
