// Check a project's caption word times against the voice:  node pipeline/check-word-times.mjs <project> [--analysis <file>]
//
// `plan` saves the word times (build/analysis.json) and what each speech chunk was heard to say on its own
// (build/chunks.json). This checks that every chunk holds the words it was heard to say, and that no word starts in a
// pause, runs across one, is too short to read, or crowds the next. Exit code 1 when something is wrong.
// See CAPTION_TIMING.md.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { ROOT } from "./env.mjs";
import { MODES } from "./modes.mjs";
import { speechChunks } from "./word-fit.mjs";

const USAGE = "Usage: node pipeline/check-word-times.mjs <project> [--analysis <file>]";
const fail = (m) => { console.error(`✖ ${m}`); process.exit(2); }; // could not check (bad input), not "problems found"
const args = process.argv.slice(2);
const at = args.indexOf("--analysis");
let analysisArg = null;
if (at >= 0) {
  analysisArg = args[at + 1];
  if (!analysisArg || analysisArg.startsWith("--")) fail(`--analysis needs a file.\n${USAGE}`);
  args.splice(at, 2);
}
const name = args[0];
if (!name) fail(USAGE);
const dir = [resolve(name), join(ROOT, "projects", name), ...Object.values(MODES).map((m) => join(ROOT, "projects", m.folder, name))].find((c) => existsSync(c) && statSync(c).isDirectory());
if (!dir) fail(`Project not found: ${name}`);
const read = (p) => {
  try { return JSON.parse(readFileSync(p, "utf8").replace(/^﻿/, "")); } catch (e) { fail(`Cannot read ${p}: ${e.message}`); }
};
const aFile = analysisArg ? resolve(analysisArg) : join(dir, "build", "analysis.json");
if (!existsSync(aFile)) fail(`No ${aFile}: run  pnpm video plan ${name}  first.`);
const a = read(aFile);
const cFile = join(dir, "build", "chunks.json");
const isTimed = (x) => x && typeof x.w === "string" && Number.isFinite(x.s) && Number.isFinite(x.e);
let clips = existsSync(cFile) ? read(cFile) : null;
if (clips && (!Array.isArray(clips) || clips.some((c) => !c || !Number.isFinite(c.start) || !Number.isFinite(c.end) || !Array.isArray(c.words) || !c.words.every(isTimed)))) fail(`${cFile} is not a list of { start, end, words: [{ w, s, e }] }. Plan the project again.`);
// a word heard after a clip's speech has ended is whisper inventing a tail; the fit ignores it (word-fit.mjs), so does this
if (clips) clips = clips.map((c) => ({ ...c, words: c.words.filter((h) => !(h.s > c.end + 0.05)) }));

const n = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const words = a.words;
if (!Array.isArray(words) || !words.length) fail(`${aFile} has no words. Plan the project again.`);
if (!words.every(isTimed)) fail(`${aFile}: every word needs w, s and e. Plan the project again.`);
if (Array.isArray(a.speech) && !a.speech.length) fail(`${aFile} has no speech spans, so nothing can be checked. Plan the project again.`);
if (!a.speech) {
  // older analyses only have the loose `voiced` spans, which hide short pauses: checking against them misleads
  console.log(`✖ ${aFile} was made by an older pipeline (no "speech" spans). Plan the project again (delete build/analysis.json, then pnpm video plan ${name}), re-time its scene cuts, then check again.`);
  process.exit(1);
}
const ch = speechChunks(a.speech);
const t = (x) => x.toFixed(2);
const problems = [];

// 1. each chunk holds the words it was heard to say: a boundary word must not sit on the wrong side of a pause.
// (Spelling differences, such as numbers written as digits, are not problems.)
if (!clips) console.log(`⚠ No build/chunks.json: plan this project again with the current pipeline to check chunk words.`);
else {
  const own = (c) => words.filter((w) => w.s >= c.start - 0.1 && w.s < c.end);
  for (let i = 0; i + 1 < clips.length; i++) {
    const A = clips[i], B = clips[i + 1];
    const hA = A.words.map((x) => n(x.w)).filter(Boolean), hB = B.words.map((x) => n(x.w)).filter(Boolean);
    const fA = own(A), fB = own(B);
    if (!hA.length || !hB.length || !fA.length || !fB.length) continue;
    const lastA = n(fA.at(-1).w), firstB = n(fB[0].w);
    if (lastA === hB[0] && lastA !== hA.at(-1)) problems.push(`"${fA.at(-1).w}" (${t(fA.at(-1).s)}) is shown before the pause at ${t(A.end)}, but it is spoken after it`);
    if (firstB === hA.at(-1) && firstB !== hB[0]) problems.push(`"${fB[0].w}" (${t(fB[0].s)}) is shown after the pause at ${t(A.end)}, but it is spoken before it`);
  }
  // speech with no caption words: often a breath whisper 'heard' as "Thank you.", so only a warning to listen to
  for (const c of clips) {
    if (!own(c).length && c.words.some((x) => n(x.w).length > 2)) console.log(`⚠ Speech at ${t(c.start)}–${t(c.end)} was heard as "${c.words.map((x) => x.w).join(" ")}" but has no caption words. If it is a breath, ignore this; if it is a word, check by ear.`);
  }
}

// 2. the words themselves
const inPause = words.filter((w) => !ch.some((c) => w.s >= c.start - 0.06 && w.s < c.end));
const across = words.filter((w) => ch.some((c, i) => i && w.s < ch[i - 1].end - 0.05 && w.e > c.start + 0.05));
const short = words.filter((w) => w.e - w.s < 0.099);
const crowd = words.filter((w, i) => i && w.s < words[i - 1].s + 0.099);
const order = words.filter((w, i) => i && w.s < words[i - 1].s);
for (const w of inPause) problems.push(`"${w.w}" starts at ${t(w.s)}, in a pause`);
for (const w of across) problems.push(`"${w.w}" (${t(w.s)}–${t(w.e)}) runs across a pause`);
for (const w of short) problems.push(`"${w.w}" at ${t(w.s)} is lit for only ${t(w.e - w.s)} s`);
for (const w of crowd) problems.push(`"${w.w}" at ${t(w.s)} starts less than 0.1 s after the word before`);
for (const w of order) problems.push(`"${w.w}" at ${t(w.s)} starts before the word before it`);

console.log(`${words.length} words, ${ch.length} speech chunks${clips ? ` (${clips.length} heard on their own)` : ""}, timing: ${a.word_timing ?? "unknown"}`);
if (/estimated/.test(a.word_timing ?? "")) console.log("⚠ Word times are estimated, not measured: turn whisper on in .env and plan again.");
if (!problems.length) console.log("✔ Caption times follow the voice.");
else { console.log(`✖ ${problems.length} problem(s):`); problems.forEach((p) => console.log("  - " + p)); process.exitCode = 1; }
