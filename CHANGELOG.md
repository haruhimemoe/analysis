# Changelog

All notable changes to `@haruhimemoe/analysis` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-18

### Added

- `SampleSchema` and `MapDemandSchema`: a score and its map's difficulty after mods. `bucketOf` sorts mods into `BUCKETS` (NM, HD, HR, HDHR, DT, HT, EZ, FL).
- `SKILLS` (aim, speed, stamina, accuracy, reading, precision) with `demand`, `execution` and `shown`.
- `AdjustmentsSchema` and `judge`: off-day ranges, dropped scores, ignored chokes per bucket, and self-ratings (`CLAIMS`).
- `buildProfile`: per skill a rating, peak, spread, outlier count and confidence, and per-bucket reads. A rating is the recency-weighted mean of a player's best typical scores: pop-off and bad-day scores outside Tukey fences (1.5 IQR) are dropped, so it follows usual play.
- `fitMap`, `fitPool` and `practicePlan`: how a player fits a map or a mappool, the limiting skill and a verdict (`VERDICTS`).

[unreleased]: https://github.com/haruhimemoe/analysis/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/haruhimemoe/analysis/releases/tag/v0.1.0
