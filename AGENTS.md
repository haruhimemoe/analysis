# AGENTS.md

`@haruhimemoe/analysis`: osu! player analysis as data. Schemas and pure functions only. Fetching scores, difficulty calculation, storage, routes, UI and Discord live in the apps.

## Rules

- **Peers only.** `zod` is the only peer dependency. No network, no DOM, no Node-only APIs, no clock and no randomness in `src/`: callers pass `now`.
- **Difficulty comes in, never computed here.** A sample's `map` is the map after mods, computed by the caller (rosu-pp or lazer). Don't add a difficulty calculator.
- **Pure.** Functions never mutate their input and never throw for bad state; they return `{ ok: false, error }`.
- **Extendable.** Schemas carry no refinements (they would be lost on `.extend()`); cross-field checks live in functions.
- **Compare a skill only with the same skill.** Each skill has its own unit. Don't add a total or cross-skill score without a model that justifies it.
- **Self-ratings never change numbers.** `claims` are reported next to what scores show.
- **Public API is pinned** by `tests/api.test.ts`. Adding or removing an export is a semver decision: say so in `CHANGELOG.md`.
- **Test first.** A behavior change starts as a failing case in the matching test file.
- **Changelog.** A change users can see gets a line under `## [Unreleased]` in `CHANGELOG.md`.
- **Releases are cut by the maintainers.** Don't bump the version, tag, push or publish unless a maintainer asks.
- Code style: Biome (2 spaces, double quotes, 100 columns). Every file starts with the `@file / @desc / @author / @created / @modified` header. Exported functions get a JSDoc block with `@function`, `@param` and `@returns`. Files under 250 lines.
- Imports inside `src/` use `.js` extensions (Node ESM).
- Docs are for their readers: `README.md` for users, this file for agents. No maintainer notes in either.

## Layout

| Path | What's there |
| --- | --- |
| `src/index.ts` | The root exports. |
| `src/result.ts` | `Result`, error codes. |
| `src/sample.ts` | `MapDemandSchema` (a map after mods), `SampleSchema` (a score), mod buckets. |
| `src/taxonomy.ts` | `SKILLS`, `TIERS`, `SKILL_TIERS`, `tierOf`, `SUB_SKILLS`, `SUB_SKILL_IDS`, `parentOf`. No imports. |
| `src/focus.ts` | `subFocus` (how much a map is about each sub-skill), `baseDemand`, `FOCUS_MIN`, stamina rule. |
| `src/skills.ts` | `demand` (what a map asks for, alt and tech gated by focus), `execution`, `performance`, `shown`. |
| `src/subskills.ts` | `subDemand`, `subShares`, `buildSubSkills`: sub-skill reads from evidence maps only. |
| `src/compare.ts` | `compareProfiles`, `edgeOf`; shapes (`skillShape`, `subSkillShape`) and level-free `similarity`. |
| `src/adjust.ts` | `AdjustmentsSchema`: off-day ranges, dropped scores, ignored chokes per bucket, claims; `judge`. |
| `src/stats.ts` | `quantile`, `typical`: Tukey fences drop pop-off and bad-day scores; recency-weighted mean of the rest. |
| `src/profile.ts` | `buildProfile`: per-skill rating, peak, spread, outliers, confidence; per-bucket reads. |
| `src/fit.ts` | `fitMap`, `fitPool`, `practicePlan`: demand over rating, bottleneck, verdict. |
| `tests/` | Vitest, one file per module; `api` pins the surface; `fixtures.ts` has helpers. |
| `scripts/smoke.mjs` | Imports the built package through its exports map (`bun run test:dist`). |
| `scripts/check-consumer.mjs` | Packs, installs with a given zod in a temp project, strict typecheck and run. |

## Before calling a change done

```sh
bun run check && bun run typecheck && bun run test && bun run test:dist
```
