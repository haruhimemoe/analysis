/**
 * @file scripts/check-consumer.mjs
 * @desc Installs the packed package with a given zod version into a throwaway project, then
 *       typechecks a consumer strictly (no skipLibCheck, so broken .d.ts can't hide as `any`)
 *       and runs it with an extended schema. Proves the zod peer range's floor. Usage:
 *       node scripts/check-consumer.mjs <zod version> (after `bun run build`). Needs the
 *       registry.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TSCONFIG = {
  compilerOptions: {
    strict: true,
    exactOptionalPropertyTypes: true,
    noEmit: true,
    skipLibCheck: false,
    module: "nodenext",
    moduleResolution: "nodenext",
    target: "ES2023",
    lib: ["ES2023", "DOM"],
    types: [],
  },
  files: ["consumer.ts"],
};

const CONSUMER = `import { z } from "zod";
import { SampleSchema, buildProfile, fitMap, type Profile, type Skill, type Verdict } from "@haruhimemoe/analysis";

const Tagged = SampleSchema.extend({ tag: z.string() });
const map = { stars: 6, aim: 3, speed: 2.5, flashlight: 0, sliderFactor: 1, speedNoteCount: 800, ar: 9.5, od: 9, cs: 4, bpm: 180, lengthSec: 120, objects: 600 };
const sample = Tagged.parse({ scoreId: 1, beatmapId: 1, mods: [], source: "pinned", playedAt: "2026-12-01T00:00:00Z", accuracy: 0.99, misses: 0, combo: 10, maxCombo: 10, passed: true, map, tag: "x" });
const built = buildProfile([sample], { now: new Date("2026-12-16T00:00:00Z"), adjustments: { claims: { aim: "strong" } } });
if (!built.ok) throw new Error(built.error.message);
const profile: Profile = built.value;
const verdict: Verdict = fitMap(profile, { key: "NM1", map }).verdict;
if (verdict !== "playable" || sample.tag !== "x") throw new Error("fit");
// @ts-expect-error an unknown skill must not typecheck (it would if types were any)
const bad: Skill = "luck";
void bad;
console.log("consumer: ok");
`;

const zod = process.argv[2];
if (!zod) throw new Error("usage: node scripts/check-consumer.mjs <zod version>");
const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const dir = mkdtempSync(path.join(tmpdir(), "analysis-consumer-"));
const run = (command, args, cwd = dir) =>
  execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

try {
  const tarball = run("npm", ["pack", "--silent", "--pack-destination", dir], root).trim();
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ type: "module", private: true }));
  run("npm", [
    "install",
    "--silent",
    "--no-audit",
    "--no-fund",
    path.join(dir, tarball),
    `zod@${zod}`,
  ]);
  writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify(TSCONFIG));
  writeFileSync(path.join(dir, "consumer.ts"), CONSUMER);
  run(path.join(root, "node_modules", ".bin", "tsc"), ["-p", dir]);
  run(process.execPath, ["--experimental-strip-types", "--no-warnings", "consumer.ts"]);
  console.log(`zod ${zod}: ok`);
} catch (error) {
  console.error(`zod ${zod}: FAILED\n${error.stdout ?? ""}${error.stderr ?? error.message}`);
  process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
