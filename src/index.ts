/**
 * @file src/index.ts
 * @desc @haruhimemoe/analysis: osu! player analysis as data. Samples in (scores with their
 *       maps' difficulty after mods), a skill profile out, and how that profile fits a map, a
 *       mappool or a practice list.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Fri Dec 18, 2026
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
export { type Comparison, compareProfiles, type Edge, EVEN, edgeOf } from "./compare.js";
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
export {
  type Bin,
  type Frequency,
  type FrequencyOptions,
  PlayTimeSchema,
  type PlayTimes,
  playFrequency,
} from "./frequency.js";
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
  accuracyShown,
  demand,
  type ExecutionOptions,
  execution,
  SKILLS,
  type Skill,
  type SkillValues,
  shown,
} from "./skills.js";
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
