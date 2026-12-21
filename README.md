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
    claims: { aim: "strong", tapping: "weak" },
  },
});
if (!profile.ok) throw new Error(profile.error.message);

const fits = fitPool(profile.value, poolMaps); // most comfortable first
const plan = practicePlan(profile.value, candidates); // stretch maps by limiting skill
```

## Skills

Six skills in three tiers. Core mechanics always matter; the tourney tier is what tourney prep cares about.

| Tier | Skill | From |
| --- | --- | --- |
| core | aim | aim difficulty |
| core | tapping | speed difficulty (stamina is a tapping sub-skill) |
| reading | reading | approach rate, plus HD |
| tourney | alt | tapping, on maps whose shape is mostly spaced, cut or odd-count streams |
| tourney | tech | the mean of aim and tapping, on maps with rhythm changes, mixed snaps or slider tech |
| tourney | precision | aim on small circles, a little more at high OD |

`SKILL_TIERS` and `tierOf(skill)` give each skill's tier. OD is not a skill: it only feeds precision and its `highOd` sub-skill. alt and tech need a map `shape`; a map asks for them only when its focus on them reaches `FOCUS_MIN` (0.5), or, with map tags, when their tag reaches its threshold (precision too).

Each skill has its own unit. Compare a player's aim with a map's aim, not with their tapping. The formulas are heuristics on difficulty attributes and map shape.

A rating follows usual play: scores far above or below the rest (outside 1.5 interquartile ranges) are dropped as pop-offs or bad days, and the rating is the mean of the best remaining values. `peak` keeps the single best; `spread` shows consistency. Scores lose half their weight every `halfLifeDays` (365 by default). Pinned scores count like best scores, so players who don't farm pp can still show their level.

## Skill index

Ratings are in different units, so `profileIndex(profile)` turns each into a 0 to 100 number at the player's usual star rating (`usualStars`: the most played of NM, HD, HR, HDHR and DT). 50 means the player handles what maps at that star rating ask for; 100 means twice that. `profileIndexAt(profile, stars)` measures at a given star rating, so two players can share one scale. `weakestSkill(index, minConfidence)` names the lowest confident skill.

## Sub-skills

| Skill | Sub-skills |
| --- | --- |
| aim | jumps, flow, sliders, sharpAngles |
| tapping | bursts, streams, stamina |
| reading | lowAr, highAr, hidden |
| alt | spacedStreams, cutStreams, oddCounts |
| tech | rhythmChanges, mixedSnaps, sliderTech |
| precision | highOd |

`subFocus(map, shape, mods)` says how much a map is about each sub-skill (0 to 1). A map is evidence for a sub-skill only when that focus reaches `FOCUS_MIN`, and then it counts at its parent's full demand, so a sub-skill read is "the hardest maps of this kind the player handles" and a streamer's jump read comes from jump maps only. `buildSubSkills(samples, stars, { now })` gives each sub-skill's rating, index (on its parent's scale, from 3 samples), sample count and drivers. Reading, precision and stamina sub-skills come from difficulty alone; the rest need a sample `shape` (`MapShapeSchema`, read from the .osu file by the caller).

`SUB_SKILL_TRUST` and `isSuggestion(sub)` mark the reads players agree with less often (flow, sharp angles, cut streams): show them as hints.

## Map tags

`mapTags(osuText)` reads a .osu file (before mods) and returns how sure the shipped models are that the map carries each of `TAG_IDS`, 0 to 1: jumps, streams, tech, spacedStreams, sliderTech, stamina, alt, precision, bursts, flowAim and sharpJumps. The models were trained on osu!'s player-voted user tags over 4,000 difficulties of 4 stars and up. A map carries a tag when its confidence reaches `TAG_THRESHOLDS[tag]` (`hasTag`), set so about 75% of tagged maps really carry it (85% for alt, precision and bursts, 65% for the suggestion-only flowAim and sharpJumps). Reading, overlaps, cut streams and wide jumps are not shipped: players tag them too unevenly to learn.

Put the result in a shape's `tags`. Then the tagged sub-skills read their tag instead of the shape's shares, and alt, tech and precision are asked for only when their own tag reaches its threshold. `osuFeatures(osuText)` gives the hand features the models read, and `tagsFromFeatures` scores them. About 2 ms a map in Node.

## Shape and similarity

A player's index says how good they are; their shape says what they are good at for their level. `skillShape(index)` and `subSkillShape(subs)` give each index minus the player's own mean. `skillSimilarity(a, b)` and `subSkillSimilarity(a, b)` compare two players' shapes with overall level removed: similar only when the root mean square gap is at most `SIMILAR_DISTANCE` (6 index points) and the shapes correlate at `SIMILAR_CORRELATION` (0.75) or more, or both are flat. `similarity(a, b)` does the same for any index record.

## More

| Function | What it gives |
| --- | --- |
| `classifyMap(map, mods?, shape?)` | a map's primary category (a skill or "mixed"), runner-up and skill shares |
| `playFrequency(plays, { timeZone, now, weeks })` | weekday by hour grid, plays per week, mod shares, star and length histograms, top mappers |
| `skillDrivers(samples, skill, { now })` / `skillTrend(samples, skill)` | the scores behind a skill rating; its monthly top average |
| `compareProfiles(a, b, pool?)` | who is ahead per skill, shared mod bucket and pool map |
| `teamProfile(members)` | best rating and holder per skill and bucket, weak skills |
| `assignPlayers(members, pool, { perMap, maxShare })` | who plays each map, hardest maps filled first |
| `draftAdvice(us, them, pool, { perMap, taken, reserved })` | every open map's edge, the best pick and the best ban |

Match costs are not here: `@haruhimemoe/osu/match` has `matchCosts`.

## License

MIT
