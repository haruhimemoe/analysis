/**
 * @file src/taxonomy.ts
 * @desc The skill taxonomy: six skills in three tiers (core mechanics, reading, tourney prep)
 *       and the sub-skills of each. No imports, so every other module can lean on it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sat Dec 19, 2026
 * @modified Mon Dec 21, 2026
 */

/**
 * The skills. aim and tapping are the core mechanics, always shown. reading is approach rate
 * and HD. alt, tech and precision are what tourney prep cares about: alternating spaced or cut
 * streams, rhythm and slider tech, and small circles at high OD.
 */
export const SKILLS = ["aim", "tapping", "reading", "alt", "tech", "precision"] as const;

/** One of SKILLS. */
export type Skill = (typeof SKILLS)[number];

/** The tiers a skill sits in, in display order. */
export const TIERS = ["core", "reading", "tourney"] as const;

/** One of TIERS. */
export type Tier = (typeof TIERS)[number];

/** Each skill's tier. */
export const SKILL_TIERS = {
  aim: "core",
  tapping: "core",
  reading: "reading",
  alt: "tourney",
  tech: "tourney",
  precision: "tourney",
} as const satisfies Record<Skill, Tier>;

/**
 * @function tierOf
 * @param skill {Skill} a skill
 * @returns {Tier} its tier
 */
export const tierOf = (skill: Skill): Tier => SKILL_TIERS[skill];

/** The sub-skills of each skill. */
export const SUB_SKILLS = {
  aim: ["jumps", "flow", "sliders", "sharpAngles"],
  tapping: ["bursts", "streams", "stamina"],
  reading: ["lowAr", "highAr", "hidden"],
  alt: ["spacedStreams", "cutStreams", "oddCounts"],
  tech: ["rhythmChanges", "mixedSnaps", "sliderTech"],
  precision: ["highOd"],
} as const satisfies Record<Skill, readonly string[]>;

/** A sub-skill id, "<skill>.<sub>", like "aim.jumps". */
export type SubSkill = { [S in Skill]: `${S}.${(typeof SUB_SKILLS)[S][number]}` }[Skill];

/** Every sub-skill id, grouped by skill in SKILLS order. */
export const SUB_SKILL_IDS: readonly SubSkill[] = SKILLS.flatMap((skill) =>
  SUB_SKILLS[skill].map((sub) => `${skill}.${sub}` as SubSkill),
);

/** How far a sub-skill's read is trusted. Suggestions come from tags or heuristics that agree
 * with players less often (flow aim, sharp angles, cut streams): show them as hints. */
export const SUB_SKILL_TRUST = {
  "aim.flow": "suggestion",
  "aim.sharpAngles": "suggestion",
  "alt.cutStreams": "suggestion",
} as const satisfies Partial<Record<SubSkill, "suggestion">>;

/**
 * @function isSuggestion
 * @param sub {SubSkill} a sub-skill id
 * @returns {boolean} whether its read is a suggestion rather than a shown read
 */
export const isSuggestion = (sub: SubSkill): boolean => sub in SUB_SKILL_TRUST;

/**
 * @function parentOf
 * @param sub {SubSkill} a sub-skill id
 * @returns {Skill} the skill it belongs to
 */
export const parentOf = (sub: SubSkill): Skill => sub.split(".")[0] as Skill;
