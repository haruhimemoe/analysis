# Changelog

All notable changes to `@haruhimemoe/analysis` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.0] - 2026-12-21

Map tags learned from players. Sub-skills trimmed to the reads players agree with. Breaking.

### Added

- `mapTags(osuText)`: how sure the shipped models are that a map is a jump, stream, tech, spaced stream, slider tech, stamina, alt, precision, burst, flow aim or sharp jump map, 0 to 1 each (`TAG_IDS`, `MapTags`). Trained on osu!'s player-voted user tags over 4,000 difficulties of 4 stars and up: logistic regression for most tags, small gradient-boosted trees for alt and precision. The models ship as JSON inside the package. About 2 ms a map.
- `TAG_THRESHOLDS`, `hasTag`, `tagFocus`, `TAG_TRUST`: a tag counts when its confidence reaches its threshold, set for 75% precision (85% for alt, precision and bursts; 65% for the suggestion-only flowAim and sharpJumps).
- `osuFeatures`, `tagsFromFeatures` and `parseOsuFile`: the hand features the models read, and a small .osu reader.
- `MapShapeSchema` takes optional `tags` (confidences by tag id).
- `gateFocus`: the focus that gates alt, tech and precision.
- `SUB_SKILL_TRUST` and `isSuggestion`: flow, sharp angles and cut streams are suggestions, not shown reads.

### Changed

- With `shape.tags`, the tagged sub-skills (jumps, flow, sharp angles, bursts, streams, stamina, spaced streams, slider tech) read their tag instead of the shape's shares, and alt, tech and precision are asked for only when their own tag reaches its threshold. Without tags, 0.3.0's share heuristics stand and precision stays ungated.
- With tags, `classifyMap` judges alt, tech and precision by their tags.

### Removed

- The `tapping.deathstreams` sub-skill (nobody tags it; stamina covers long runs) and `precision.smallCs` (small circles are what precision means). `MapShape.deathShare` is optional and unused.

## [0.3.0] - 2026-12-19

A new skill taxonomy and reads that tell players apart. Breaking.

### Changed

- `SKILLS` is now `aim`, `tapping`, `reading`, `alt`, `tech`, `precision`, in three tiers: core (aim, tapping), reading, and tourney (alt, tech, precision).
- `speed` is renamed `tapping`. `stamina` and `accuracy` are removed as skills: stamina is now the `tapping.stamina` sub-skill, and OD only feeds `precision` (a little) and `precision.highOd`.
- `SUB_SKILLS` is now aim: jumps, flow, sliders, sharpAngles; tapping: bursts, streams, deathstreams, stamina; reading: lowAr, highAr, hidden; alt: spacedStreams, cutStreams, oddCounts; tech: rhythmChanges, mixedSnaps, sliderTech; precision: smallCs, highOd. Removed ids: `speed.*`, `stamina.sustained`, `accuracy.od`, `accuracy.rhythm`, `precision.sharpAngles` (now `aim.sharpAngles`).
- `demand(map, mods?, shape?)` takes the map's shape. alt and tech are asked for only when the shape's focus on them reaches `FOCUS_MIN`; without a shape they are 0. Precision is aim times CS / 4, scaled 0.8 to 1 by OD, and its shown value weighs accuracy by half.
- `subDemand` and `subShares` take `shape` as `MapShape | undefined`. A sub-skill is asked for at its parent's full demand when the map's focus on it reaches `FOCUS_MIN`, else 0, so sub-skill reads come from evidence maps only instead of echoing the parent. Reading, precision and stamina sub-skills no longer need a shape.
- `classifyMap(map, mods?, shape?)`: `MAP_CATEGORIES` is `SKILLS` plus `"mixed"`. Close calls are "mixed" (they were "tech"); slider-heavy aim maps and shapes about rhythm, snaps or slider tech are "tech".
- `FitInput` takes an optional `shape`, so pools can be fit on alt and tech.
- `expectedAt` returns the new skills. `profileIndexAt` no longer measures stamina at its own stars (stamina is a sub-skill now).

### Added

- `TIERS`, `SKILL_TIERS`, `tierOf` and the `Tier` type.
- `subFocus`, `skillFocus`, `baseDemand`, `FOCUS_MIN` and `performance`.
- Shape and similarity: `shapeOf`, `skillShape`, `subSkillShape`, `similarity`, `skillSimilarity`, `subSkillSimilarity`, `MIN_SHARED`, `SIMILAR_DISTANCE`, `SIMILAR_CORRELATION`, `FLAT` and the `Similarity` and `IndexValues` types. Each player's indexes are centred on their own mean, so two players are similar only when their strengths match, whatever their level.
- `MapShapeSchema` takes four optional shares (missing reads as 0): `spacedStreamShare`, `cutStreamShare`, `oddBurstShare` (alt) and `snapMix` (tech).

## [0.2.0] - 2026-12-19

### Added

- `SkillRead.stars`: the mean star rating of the top scores behind a skill's rating.
- Stamina's index is measured at the lower of the usual stars and the stars of the long maps it reads, so a player who mostly plays short DT maps isn't read as low on stamina.
- Skill index: `skillIndex`, `profileIndex`, `profileIndexAt`, `usualStars`, `INDEX_MID` and the `SkillIndex` type. Each skill gets a 0 to 100 number measured against what maps at the player's usual star rating ask for: 50 matches it, 100 is twice that. `profileIndexAt` puts two players on one scale. `expectedAt` is now exported.
- `weakestSkill`: the lowest index among skills with enough confidence. Use it instead of comparing raw ratings, which are in different units.
- Sub-skills: `SUB_SKILLS`, `SUB_SKILL_IDS`, `parentOf`, `subDemand`, `subShares`, `buildSubSkills` and `MIN_SUB_SAMPLES`. Fourteen sub-skills split the six skills by map shape (jumps, flow, sliders, bursts, streams, deathstreams, sustained, od, rhythm, low AR, high AR, hidden, small CS, sharp angles). Sub-skill indexes sit on their parent skill's scale.
- `MapShapeSchema` and `MapShape`: a map's layout read from its .osu file by the caller. `SampleSchema` takes an optional `shape`; samples without one count toward skills only.
- `STAMINA_MIN_SECONDS` (60) and `countsForStamina`.

### Changed

- Maps shorter than 60 seconds of play ask for no stamina, so `buildProfile` leaves them out of the stamina read (its samples, spread and confidence).

## [0.1.0] - 2026-12-19

### Added

- `classifyMap` and `MAP_CATEGORIES`: what a map is mostly about (aim, speed, stamina, accuracy, reading, precision), or "tech" when no skill leads by `MIX_MARGIN` or an aim map is slider-heavy. Each skill is judged against what a typical map of the same star rating asks for.
- `playFrequency` and `PlayTimeSchema`: plays by weekday and hour and per week in a time zone, mod bucket shares, star and length histograms, top mappers.
- `skillDrivers` and `skillTrend`: the scores behind a skill rating and its month by month top average.
- `compareProfiles` and `edgeOf`: two players per skill, per shared mod bucket and per pool map, with an "even" band (`EVEN`, 3%).
- `teamProfile`, `assignPlayers`, `teamLoad`, `draftAdvice` and `DraftStepSchema`: team coverage and weak skills, who plays each map, and pick and ban advice against another team.
- `SampleSchema` and `MapDemandSchema`: a score and its map's difficulty after mods. `bucketOf` sorts mods into `BUCKETS` (NM, HD, HR, HDHR, DT, HT, EZ, FL).
- `SKILLS` (aim, speed, stamina, accuracy, reading, precision) with `demand`, `execution` and `shown`.
- `AdjustmentsSchema` and `judge`: off-day ranges, dropped scores, ignored chokes per bucket, and self-ratings (`CLAIMS`).
- `buildProfile`: per skill a rating, peak, spread, outlier count and confidence, and per-bucket reads. A rating is the recency-weighted mean of a player's best typical scores: pop-off and bad-day scores outside Tukey fences (1.5 IQR) are dropped, so it follows usual play.
- `fitMap`, `fitPool` and `practicePlan`: how a player fits a map or a mappool, the limiting skill and a verdict (`VERDICTS`).

[unreleased]: https://github.com/haruhimemoe/analysis/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/haruhimemoe/analysis/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/haruhimemoe/analysis/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/haruhimemoe/analysis/releases/tag/v0.1.0
