# Changelog

All notable changes to `@haruhimemoe/analysis` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `SkillRead.stars`: the mean star rating of the top scores behind a skill's rating.

### Fixed

- Stamina's index is measured at the lower of the usual stars and the stars of the long maps it reads. A player who mostly plays short DT maps no longer gets a low stamina index just because DT sets their usual stars.

## [0.2.0] - 2026-12-19

### Added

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

[unreleased]: https://github.com/haruhimemoe/analysis/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/haruhimemoe/analysis/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/haruhimemoe/analysis/releases/tag/v0.1.0
