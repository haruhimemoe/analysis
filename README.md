# @haruhimemoe/analysis

osu! player analysis as data: zod schemas and pure functions that turn a player's scores into a skill profile, and tell how that profile fits a map, a mappool or a practice list.

It does not fetch scores or calculate difficulty. Give it each score with its map's difficulty after mods (from rosu-pp or lazer), and it does the rest.

## Install

```sh
bun add @haruhimemoe/analysis zod
```

## Use

```ts
import { buildProfile, fitPool, practicePlan } from "@haruhimemoe/analysis";

const profile = buildProfile(samples, {
  now: new Date(),
  adjustments: {
    excludeRanges: [{ from: "2026-12-17T00:00:00Z", to: "2026-12-17T23:59:59Z", reason: "off day" }],
    ignoreChokes: ["DT"],
    claims: { aim: "strong", speed: "weak" },
  },
});
if (!profile.ok) throw new Error(profile.error.message);

const fits = fitPool(profile.value, poolMaps); // most comfortable first
const plan = practicePlan(profile.value, candidates); // stretch maps by limiting skill
```

## Skills

| Skill | From |
| --- | --- |
| aim | aim difficulty |
| speed | speed difficulty |
| stamina | speed, held over many hard notes |
| accuracy | the OD a high accuracy is kept on |
| reading | approach rate, plus HD |
| precision | aim on small circles |

Each skill has its own unit. Compare a player's aim with a map's aim, not with their speed. The formulas are heuristics on difficulty attributes, version 0.

A rating follows usual play: scores far above or below the rest (outside 1.5 interquartile ranges) are dropped as pop-offs or bad days, and the rating is the mean of the best remaining values. `peak` keeps the single best; `spread` shows consistency. Scores lose half their weight every `halfLifeDays` (365 by default). Pinned scores count like best scores, so players who don't farm pp can still show their level.

## More

| Function | What it gives |
| --- | --- |
| `classifyMap(map, mods?)` | a map's primary category (a skill or "tech"), runner-up and skill shares |
| `playFrequency(plays, { timeZone, now, weeks })` | weekday by hour grid, plays per week, mod shares, star and length histograms, top mappers |
| `skillDrivers(samples, skill, { now })` / `skillTrend(samples, skill)` | the scores behind a skill rating; its monthly top average |
| `compareProfiles(a, b, pool?)` | who is ahead per skill, shared mod bucket and pool map |
| `teamProfile(members)` | best rating and holder per skill and bucket, weak skills |
| `assignPlayers(members, pool, { perMap, maxShare })` | who plays each map, hardest maps filled first |
| `draftAdvice(us, them, pool, { perMap, taken, reserved })` | every open map's edge, the best pick and the best ban |

Match costs are not here: `@haruhimemoe/osu/match` has `matchCosts`.

## License

MIT
