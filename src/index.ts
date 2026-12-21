/**
 * @file src/index.ts
 * @desc @haruhimemoe/analysis: osu! player analysis as data. Samples in (scores with their
 *       maps' difficulty after mods), a skill profile out, and how that profile fits a map, a
 *       mappool or a practice list.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Mon Dec 21, 2026
 */

export {
  type Adjustments,
  AdjustmentsSchema,
  CLAIMS,
  type Claim,
  type Judged,
  judge,
  RangeSchema,
} from "./adjust.js";
export {
  classifyMap,
  MAP_CATEGORIES,
  type MapCategory,
  type MapClass,
  MIN_SHARE,
  MIX_MARGIN,
} from "./classify.js";
export {
  type Comparison,
  compareProfiles,
  type Edge,
  EVEN,
  edgeOf,
  FLAT,
  type IndexValues,
  MIN_SHARED,
  SIMILAR_CORRELATION,
  SIMILAR_DISTANCE,
  type Similarity,
  shapeOf,
  similarity,
  skillShape,
  skillSimilarity,
  subSkillShape,
  subSkillSimilarity,
} from "./compare.js";
export { type Features, osuFeatures } from "./features.js";
export {
  type FitInput,
  fitMap,
  fitPool,
  type MapFit,
  type PracticePlan,
  practicePlan,
  VERDICTS,
  type Verdict,
} from "./fit.js";
export { baseDemand, FOCUS_MIN, gateFocus, skillFocus, subFocus } from "./focus.js";
export {
  type Bin,
  type Frequency,
  type FrequencyOptions,
  PlayTimeSchema,
  type PlayTimes,
  playFrequency,
} from "./frequency.js";
export { type HitObject, type OsuFile, parseOsuFile, type TimingPoint } from "./osu-file.js";
export {
  type BucketRead,
  buildProfile,
  type Profile,
  type ProfileOptions,
  type SkillRead,
} from "./profile.js";
export { type AnalysisError, type AnalysisErrorCode, fail, ok, type Result } from "./result.js";
export {
  BUCKETS,
  type Bucket,
  bucketOf,
  hasHidden,
  type MapDemand,
  MapDemandSchema,
  type Sample,
  SampleSchema,
  SOURCES,
  type Source,
} from "./sample.js";
export {
  expectedAt,
  INDEX_MID,
  profileIndex,
  profileIndexAt,
  type SkillIndex,
  skillIndex,
  usualStars,
  weakestSkill,
} from "./scale.js";
export { type MapShape, MapShapeSchema } from "./shape.js";
export {
  accuracyShown,
  countsForStamina,
  demand,
  type ExecutionOptions,
  execution,
  performance,
  type SkillValues,
  STAMINA_MIN_SECONDS,
  shown,
} from "./skills.js";
export {
  buildSubSkills,
  MIN_SUB_SAMPLES,
  type SubSkillRead,
  subDemand,
  subShares,
} from "./subskills.js";
export {
  hasTag,
  type MapTags,
  mapTags,
  TAG_IDS,
  TAG_THRESHOLDS,
  TAG_TRUST,
  type TagId,
  type TagTrust,
  tagFocus,
  tagsFromFeatures,
} from "./tags.js";
export {
  isSuggestion,
  parentOf,
  SKILL_TIERS,
  SKILLS,
  type Skill,
  SUB_SKILL_IDS,
  SUB_SKILL_TRUST,
  SUB_SKILLS,
  type SubSkill,
  TIERS,
  type Tier,
  tierOf,
} from "./taxonomy.js";
export {
  type Assignment,
  assignPlayers,
  type DraftAdvice,
  type DraftStep,
  DraftStepSchema,
  draftAdvice,
  type MapEdge,
  type Member,
  type TeamProfile,
  teamLoad,
  teamProfile,
} from "./team.js";
export { type SkillDriver, type SkillTrendPoint, skillDrivers, skillTrend } from "./trend.js";
