import test from "node:test";
import assert from "node:assert/strict";
import { fitWordsToSegments, hintsFromClips, speechChunks } from "./word-fit.mjs";

const seg = (start, end) => ({ start, end });
const w = (word, s, e, k) => ({ w: word, s, e, seg: k });

test("a block whisper placed too early is moved into its segment, keeping its spacing", () => {
  // clip 1 is fine; clip 2 really speaks 18.77-20.63 but whisper put it at 17.93
  const words = [w("The", 17.42, 17.6, 0), w("pocket.", 17.69, 17.9, 0), w("There.", 17.93, 18.3, 1), w("Impossible", 18.56, 19.3, 1), w("to", 19.35, 19.45, 1), w("reach.", 19.5, 19.7, 1)];
  const moved = fitWordsToSegments(words, [seg(17.46, 18.62), seg(18.77, 20.63)]);
  assert.equal(moved, 1);
  assert.ok(Math.abs(words[2].s - 18.83) < 0.01, `first word at ${words[2].s}`);
  assert.ok(Math.abs(words[3].s - 19.46) < 0.01 && Math.abs(words[5].s - 20.4) < 0.01, "spacing kept");
  assert.ok(words[5].e <= 20.63, "inside the clip");
  assert.deepEqual([words[0].s, words[1].s], [17.42, 17.69], "the correct clip is untouched");
});

test("a block that is too long for its clip once moved is squeezed to fit", () => {
  const words = [w("a", 0.0, 0.5, 0), w("b", 1.0, 1.5, 0), w("c", 2.0, 2.5, 0)];
  fitWordsToSegments(words, [seg(1, 3)]);
  assert.ok(words[0].s >= 1 && words[2].e <= 3, JSON.stringify(words));
  assert.ok(words[0].s < words[1].s && words[1].s < words[2].s, "order kept");
});

test("words that already lie in their segments are not changed, and estimated words are left alone", () => {
  const words = [w("x", 0.3, 0.6, 0), w("y", 0.7, 1.0, 0), w("z", 5, 5.4, 1)];
  const copy = JSON.stringify(words);
  assert.equal(fitWordsToSegments(words, [seg(0.25, 1.2), seg(4.9, 5.6)]), 0);
  assert.equal(JSON.stringify(words), copy);
  // an unmatched (estimated) word is never moved on its own
  const est = [w("p", 9, 9.4, 0)];
  assert.equal(fitWordsToSegments(est, [seg(1, 2)], [false]), 0);
  assert.equal(est[0].s, 9);
});

import { fitWordsToSpeech } from "./word-fit.mjs";

// Speech spans in these tests cover the words they hold, as analysis.speech does for a real voice.

test("a word whisper started inside a pause moves to where the speech resumes", () => {
  // "...Arab neighbors. Then | Egypt's president, Gamal": whisper put "Egypt's" at 9.77, in the silence
  const words = [w("neighbors.", 8.82, 9.46), w("Then", 9.46, 9.77), w("Egypt's", 9.77, 10.46), w("president,", 10.46, 11.16), w("Gamal", 11.16, 11.58)];
  fitWordsToSpeech(words, [[8.8, 9.72], [10.33, 11.6]]);
  assert.ok(words[2].s >= 10.25 && words[2].s < 10.4, `Egypt's at ${words[2].s}`);
  assert.ok(words[1].e <= 9.8, "Then stays before the pause (whisper itself pauses there)");
  assert.ok(words[2].s < words[3].s && words[3].s < words[4].s, "order kept");
});

test("a phrase's last word whisper put in the pause goes back before it", () => {
  // "Then came their boldest move." ends at 68.57; whisper started "move." at 68.82, in the pause
  const words = [w("Then", 67.09, 67.54), w("came", 67.54, 67.69), w("their", 67.69, 68.06), w("boldest", 68.06, 68.78), w("move.", 68.82, 69.28), w("With", 69.15, 69.45), w("Iran's", 69.45, 69.9), w("help,", 69.9, 70.5)];
  fitWordsToSpeech(words, [[67.07, 68.57], [69.1, 70.55]]);
  assert.ok(words[4].e <= 68.6, `move. ends at ${words[4].e}`);
  assert.ok(words[5].s >= 69.0, "the next phrase starts after the pause");
});

test("a new sentence's first word whisper left before a pause goes after it", () => {
  // "...importantly, Iran. | He called it the Periphery Doctrine.": speech 30.63-31.17, then 31.67-33.2
  const words = [w("Iran.", 30.61, 31.02), w("He", 31.02, 31.25), w("called", 31.25, 31.51), w("it", 31.51, 31.63), w("the", 31.63, 31.81), w("Periphery", 31.81, 32.35), w("Doctrine.", 32.35, 33.23)];
  fitWordsToSpeech(words, [[30.63, 31.17], [31.67, 33.2]]);
  assert.ok(words[1].s >= 31.6, `He at ${words[1].s}`);
  for (let i = 1; i < words.length; i++) assert.ok(words[i].s > words[i - 1].s, "strictly in order");
});

test("a mid-sentence pause without punctuation keeps its words on the right sides", () => {
  // "...nationalism. | So Israel's | first prime minister,": whisper has "So" 16.92 and "Israel's" 17.20-18.32
  const words = [w("Arab", 14.65, 14.88), w("nationalism.", 14.88, 15.81), w("So", 16.92, 17.2), w("Israel's", 17.2, 18.32), w("first", 18.32, 19.04), w("prime", 19.04, 19.34), w("minister,", 19.34, 19.94)];
  fitWordsToSpeech(words, [[14.6, 15.7], [16.07, 17.17], [18.13, 19.95]]);
  assert.ok(words[2].s < 16.1 && words[3].e <= 17.2, `So ${words[2].s}, Israel's ${words[3].s}-${words[3].e}`);
  assert.ok(Math.abs(words[4].s - 18.08) < 0.06, `first at ${words[4].s}`);
  assert.ok(words[1].e <= 15.75, "nationalism. stays before the pause");
});

test("after a sentence end, words whisper left before the pause move after it", () => {
  // «… وخمسة وستين،» ends at 102.8; whisper gave «نقلت» the same time as «وستين،», but it is said after the pause
  const words = [w("وفي", 99.64, 100.01), w("عام", 100.01, 100.39), w("ألف", 100.7, 100.98), w("وتسعمئة", 101.1, 101.56), w("وخمسة", 101.57, 102.11), w("وستين،", 102.2, 102.71), w("نقلت", 102.2, 102.71), w("إسرائيل", 102.54, 103.4), w("إلى", 103.4, 103.83), w("إيران", 103.83, 104.41), w("أبقارًا", 104.41, 105.5)];
  fitWordsToSpeech(words, [[99.67, 102.8], [103.07, 105.6]]);
  assert.ok(words[6].s >= 103.0, `نقلت at ${words[6].s}`);
  assert.ok(words[5].e <= 102.85, "وستين، stays before the pause");
});

test("a phrase's last word spoken after a pause is not pulled back when that speech would be left empty", () => {
  // «… اسم: عقيدة | الأطراف.» then a pause and «وكان»: the speech 50.47-51.87 is «الأطراف.»
  const words = [w("اسم:", 48.88, 49.24), w("عقيدة", 49.24, 50.21), w("الأطراف.", 50.21, 51.3), w("وكان", 52.0, 52.59), w("شاه", 52.59, 52.85)];
  fitWordsToSpeech(words, [[48.8, 49.43], [49.67, 50.2], [50.47, 51.87], [52.47, 52.9]]);
  assert.ok(words[2].s >= 50.35, `الأطراف. at ${words[2].s}`);
});

test("short gaps inside speech are not pauses, and missing speech spans change nothing", () => {
  const words = [w("In", 38.04, 38.2), w("1950,", 38.2, 39.6)];
  fitWordsToSpeech(words, [[37.9, 38.13], [38.25, 39.6]]); // a 0.12 s gap: one phrase
  assert.ok(Math.abs(words[0].s - 37.85) < 0.1 && words[1].s > words[0].s, JSON.stringify(words));
  const again = [w("x", 1, 2), w("y", 2, 3)], copy = JSON.stringify(again);
  assert.equal(fitWordsToSpeech(again, undefined), 0);
  assert.equal(fitWordsToSpeech(again, []), 0);
  assert.equal(JSON.stringify(again), copy);
});

test("words whisper gave the same instant each get time to light up, inside their phrase", () => {
  // "The Shah of Iran was listening,": whisper put "The", "Shah" and "of" all at 34.23
  const words = [w("The", 34.23, 34.23), w("Shah", 34.23, 34.23), w("of", 34.23, 34.59), w("Iran", 34.59, 34.69), w("was", 34.69, 34.82), w("listening,", 34.82, 35.5)];
  fitWordsToSpeech(words, [[34.2, 35.5]]);
  for (let i = 1; i < words.length; i++) assert.ok(words[i].s - words[i - 1].s >= 0.099, `${words[i].w} at ${words[i].s}`);
  assert.ok(words[0].s >= 34.14 && words[5].s < 35.5, JSON.stringify(words.map((x) => x.s)));
});

test("with clips given, no word is moved out of its clip", () => {
  // two speakers: clip 0 ends at 2.0, clip 1 starts at 2.3; whisper put clip 0's last word late, in clip 1's speech
  const words = [w("Hello", 0.1, 0.5, 0), w("there", 0.5, 1.0, 0), w("friend.", 1.9, 2.6, 0), w("Hi", 2.6, 2.9, 1), w("back.", 2.9, 3.4, 1)];
  fitWordsToSpeech(words, [[0.1, 1.95], [2.3, 3.4]], [seg(0.05, 2.0), seg(2.3, 3.5)]);
  assert.ok(words[2].e <= 2.05, `friend. ends at ${words[2].e}`);
  assert.ok(words[3].s >= 2.25, `Hi at ${words[3].s}`);
});

test("words whisper bunched together share the time up to the next timed word, by length", () => {
  // «شكّلت إسرائيل وإيران وتركيا حلفاً»: whisper put the three names within 0.1 s; «حلفاً» starts at 79.14
  const words = [w("شكّلت", 76.63, 78.2), w("إسرائيل", 78.2, 78.2), w("وإيران", 78.2, 78.3), w("وتركيا", 78.3, 79.14), w("حلفاً", 79.14, 79.62)];
  fitWordsToSpeech(words, [[76.6, 79.7]]);
  const d = words.slice(1, 4).map((x) => x.e - x.s);
  assert.ok(d.every((x) => x > 0.2), `durations ${d.map((x) => x.toFixed(2))}`);
  assert.ok(words[4].s >= words[3].s + 0.2, "the next word keeps its place after them");
});

test("each chunk heard on its own decides which words it holds, even when whisper's times are a chunk off", () => {
  // "… one idea: | Arab nationalism. | So Israel's first …": whisper put every word a whole chunk early
  const words = [w("one", 14.2, 14.35), w("idea:", 14.35, 14.66), w("Arab", 14.66, 14.87), w("nationalism.", 14.87, 15.7), w("So", 16.02, 16.25), w("Israel's", 16.25, 17.17), w("first", 18.08, 18.83)];
  const speech = [[13.3, 15.7], [16.07, 17.17], [18.2, 21.6]];
  const clips = [
    { start: 13.3, end: 15.7, words: [{ w: "one", s: 15.1, e: 15.3 }, { w: "idea.", s: 15.3, e: 15.65 }] },
    { start: 16.07, end: 17.17, words: [{ w: "Arab", s: 16.0, e: 16.3 }, { w: "Nationalism", s: 16.3, e: 17.1 }] },
    { start: 18.2, end: 21.6, words: [{ w: "So", s: 17.75, e: 18.1 }, { w: "Israel's", s: 18.15, e: 18.6 }, { w: "first", s: 18.6, e: 18.9 }] },
  ];
  const hints = hintsFromClips(words, clips);
  assert.deepEqual(hints.map((h) => h && h.chunk), [13.3, 13.3, 16.07, 16.07, 18.2, 18.2, 18.2]);
  fitWordsToSpeech(words, speech, undefined, hints);
  assert.ok(words[2].s >= 16.0 && words[3].s > words[2].s && words[3].e <= 17.17, `Arab nationalism at ${words[2].s}-${words[3].e}`);
  assert.ok(words[4].s >= 18.1, `So at ${words[4].s}`); // its clip heard it in the silence before the chunk
  assert.ok(words[5].s >= words[4].s + 0.15, `Israel's at ${words[5].s}`);
  assert.ok(words[1].e <= 15.7, "idea: ends with its chunk");
});

test("a chunk the clips did not hear falls back to whisper's own times", () => {
  const words = [w("Hello", 0.1, 0.5), w("there.", 0.5, 0.9), w("Bye.", 2.0, 2.4)];
  const hints = hintsFromClips(words, [{ start: 2.0, end: 2.5, words: [{ w: "Bye", s: 1.7, e: 2.4 }] }]);
  assert.deepEqual(hints.map((h) => !!h), [false, false, true]);
  fitWordsToSpeech(words, [[0.12, 0.92], [2.0, 2.5]], undefined, hints);
  assert.ok(Math.abs(words[0].s - 0.07) < 0.06 && words[1].e <= 0.92, `Hello there. at ${words[0].s}-${words[1].e}`);
  assert.ok(words[2].s >= 1.95, `Bye. at ${words[2].s}`);
  assert.equal(Object.keys(words[0]).includes("_hint"), false, "no helper fields are left on the words");
});

test("speechChunks merges gaps shorter than a pause", () => {
  assert.deepEqual(speechChunks([[0, 1], [1.1, 2], [2.3, 3]]), [{ start: 0, end: 2 }, { start: 2.3, end: 3 }]);
});

test("a word whisper invents after a clip's speech does not pull a script word into that chunk", () => {
  // "… we go | you": the clip of "we go" also 'hears' a trailing "you" in its silence; the real "you" is a short chunk
  const words = [w("we", 1.5, 1.9), w("go", 1.9, 2.4), w("you", 3.05, 3.2)];
  const clips = [{ start: 1.5, end: 2.5, words: [{ w: "we", s: 1.5, e: 1.9 }, { w: "go", s: 1.9, e: 2.4 }, { w: "you", s: 2.6, e: 2.8 }] }];
  const hints = hintsFromClips(words, clips);
  assert.equal(hints[2], null);
  fitWordsToSpeech(words, [[1.5, 2.5], [3, 3.2]], undefined, hints);
  assert.ok(words[2].s >= 2.9, `you at ${words[2].s}`);
});

test("a hint pointing away from a chunk too short to be heard is not trusted", () => {
  // the clip of "we go" also 'hears' "you" inside its speech; the real "you" is a 0.2 s chunk no clip heard
  const words = [w("we", 1.5, 1.9), w("go", 1.9, 2.3), w("you", 3.02, 3.18)];
  const clips = [{ start: 1.5, end: 2.5, words: [{ w: "we", s: 1.5, e: 1.9 }, { w: "go", s: 1.9, e: 2.3 }, { w: "you", s: 2.3, e: 2.45 }] }];
  fitWordsToSpeech(words, [[1.5, 2.5], [3, 3.2]], undefined, hintsFromClips(words, clips));
  assert.ok(words[2].s >= 2.9, `you at ${words[2].s}`);
});

test("a one-word answer alone in a chunk too short to hear goes back to it, not to the next chunk", () => {
  // episode 2: "A slow laptop? Yes. That's about the laptop." "Yes." is spoken 57.47-57.70, but whisper gave it no
  // length at 58.28, the start of the next chunk
  const words = [w("slow", 56.15, 56.36, 0), w("laptop?", 56.36, 56.66, 0), w("Yes.", 58.28, 58.28, 0), w("That's", 58.28, 58.61, 0), w("about", 58.61, 58.76, 0), w("the", 58.76, 58.94, 0), w("laptop.", 58.94, 59.3, 0)];
  const voiced = [[55.933, 56.033], [56.133, 56.5], [56.6, 56.767], [57.467, 57.7], [58.333, 59.033], [59.133, 59.3]];
  fitWordsToSpeech(words, voiced, [seg(55.9, 59.4)]);
  assert.ok(words[2].s >= 57.4 && words[2].s < 57.7 && words[2].e <= 57.71, `Yes. at ${words[2].s}-${words[2].e}`);
  assert.ok(words[3].s >= 58.28 && words[3].s < 58.45, `That's at ${words[3].s}`);
});

test("a zero-length word in the middle of a phrase is not pulled into an earlier chunk", () => {
  const words = [w("one", 1.0, 1.3, 0), w("two", 2.0, 2.0, 0), w("three", 2.0, 2.4, 0)];
  const voiced = [[0.95, 1.3], [1.5, 1.7], [1.95, 2.45]];
  fitWordsToSpeech(words, voiced, [seg(0.9, 2.5)]);
  assert.ok(words[1].s >= 1.9, `two at ${words[1].s}`);
});

test("the same answer goes back when whisper's own time for it overlaps the short chunk", () => {
  // the real run: whisper heard "Yes." at 56.80-57.76, across the short chunk, and the fit still gave it to the next one
  const words = [w("slow", 56.15, 56.36, 0), w("laptop?", 56.36, 56.66, 0), w("Yes.", 56.8, 57.76, 0), w("That's", 58.28, 58.61, 0), w("about", 58.61, 58.76, 0), w("the", 58.76, 58.94, 0), w("laptop.", 58.94, 59.3, 0)];
  const voiced = [[55.933, 56.033], [56.133, 56.5], [56.6, 56.767], [57.467, 57.7], [58.333, 59.033], [59.133, 59.3]];
  fitWordsToSpeech(words, voiced, [seg(55.9, 59.4)]);
  assert.ok(words[2].s < 58 && words[2].e <= 57.71, `Yes. at ${words[2].s}-${words[2].e}`);
  assert.ok(words[3].s >= 58.28, `That's at ${words[3].s}`);
});
