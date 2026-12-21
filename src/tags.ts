/**
 * @file src/tags.ts
 * @desc Map tags from a .osu file: how sure the shipped models are that a map is a jump map, a
 *       stream map, an alt map and so on, 0 to 1 each. The models were trained in the skillset
 *       lab on osu!'s player-voted user tags (4,000 difficulties, 4* and up, grouped by set),
 *       logistic regression for most tags and small gradient-boosted trees for alt and
 *       precision. Each tag has a threshold picked so a map over it carries the tag at the
 *       tag's precision bar: 0.75 for most, 0.85 for alt, precision and bursts, 0.65 for the
 *       suggestion-only tags (flow aim, sharp jumps). Tags too noisy to trust (reading,
 *       overlaps, cutstreams, wide jumps) are not shipped.
 * @author David @dvhsh (https://dvh.sh)
 * @created Mon Dec 21, 2026
 * @modified Mon Dec 21, 2026
 */

import { type Features, osuFeatures } from "./features.js";
import raw from "./tag-models.json" with { type: "json" };

/** The tags the models read. */
export const TAG_IDS = [
  "jumps",
  "streams",
  "tech",
  "spacedStreams",
  "sliderTech",
  "stamina",
  "alt",
  "precision",
  "bursts",
  "flowAim",
  "sharpJumps",
] as const;

/** One of TAG_IDS. */
export type TagId = (typeof TAG_IDS)[number];

/** How far a tag is trusted: shown as a read, or only as a suggestion. */
export type TagTrust = "shown" | "suggestion";

/** Each tag's trust. Suggestions never gate a skill on their own. */
export const TAG_TRUST = {
  jumps: "shown",
  streams: "shown",
  tech: "shown",
  spacedStreams: "shown",
  sliderTech: "shown",
  stamina: "shown",
  alt: "shown",
  precision: "shown",
  bursts: "shown",
  flowAim: "suggestion",
  sharpJumps: "suggestion",
} as const satisfies Record<TagId, TagTrust>;

/** A map's confidence per tag, 0 to 1. */
export type MapTags = Record<TagId, number>;

type Logistic = { kind: "logistic"; bias: number; weights: Record<string, number> };
/** One node of a tree: [feature, threshold, left, right] (go left when value <= threshold) or [leaf]. */
type Node = [number, number, number, number] | [number];
type Trees = { kind: "trees"; base: number; features: string[]; trees: Node[][] };
type Model = (Logistic | Trees) & { threshold: number };

/** The osu! user tag each id was trained on. */
const SOURCE: Record<TagId, string> = {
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

const MODELS = (raw as unknown as { tags: Record<string, Model> }).tags;
const modelOf = (tag: TagId): Model => MODELS[SOURCE[tag]] as Model;

/** Each tag's threshold: a confidence at or over it means the map carries the tag. */
export const TAG_THRESHOLDS = Object.fromEntries(
  TAG_IDS.map((tag) => [tag, modelOf(tag).threshold]),
) as Record<TagId, number>;

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));
const value = (f: Features, name: string | undefined): number => {
  const v = name === undefined ? 0 : f[name];
  return v !== undefined && Number.isFinite(v) ? v : 0;
};

const logit = (model: Model, f: Features): number => {
  if (model.kind === "logistic") {
    let z = model.bias;
    for (const [name, w] of Object.entries(model.weights)) z += w * value(f, name);
    return z;
  }
  let z = model.base;
  for (const tree of model.trees) {
    let node = tree[0];
    while (node && node.length === 4) {
      const [feature, threshold, left, right] = node;
      node = tree[value(f, model.features[feature]) <= threshold ? left : right];
    }
    z += node?.[0] ?? 0;
  }
  return z;
};

/**
 * @function tagsFromFeatures
 * @param features {Features} a map's hand features (osuFeatures)
 * @returns {MapTags} the confidence per tag, 0 to 1
 */
export const tagsFromFeatures = (features: Features): MapTags =>
  Object.fromEntries(
    TAG_IDS.map((tag) => [tag, sigmoid(logit(modelOf(tag), features))]),
  ) as MapTags;

/**
 * @function mapTags
 * @param osuText {string} a .osu file's text (osu!standard, before mods)
 * @returns {MapTags} the confidence per tag, 0 to 1 (about 2 ms a map)
 */
export const mapTags = (osuText: string): MapTags => tagsFromFeatures(osuFeatures(osuText));

/**
 * @function tagFocus
 * @param tag {TagId} a tag
 * @param confidence {number} the map's confidence on it, 0 to 1
 * @returns {number} the confidence rescaled so the tag's threshold sits at 0.5 (FOCUS_MIN):
 *          linear from 0 to the threshold, then from the threshold to 1
 */
export const tagFocus = (tag: TagId, confidence: number): number => {
  const c = Math.min(1, Math.max(0, Number.isFinite(confidence) ? confidence : 0));
  const t = TAG_THRESHOLDS[tag];
  if (c >= t) return t >= 1 ? 1 : 0.5 + (0.5 * (c - t)) / (1 - t);
  return t <= 0 ? 0.5 : (0.5 * c) / t;
};

/**
 * @function hasTag
 * @param tags {Partial<MapTags>} a map's confidences
 * @param tag {TagId} a tag
 * @returns {boolean} whether the map's confidence reaches the tag's threshold
 */
export const hasTag = (tags: Partial<MapTags>, tag: TagId): boolean =>
  (tags[tag] ?? 0) >= TAG_THRESHOLDS[tag];
