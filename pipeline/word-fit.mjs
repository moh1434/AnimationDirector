// whisper.cpp word times are loose: after a pause it often puts a word's start well before the sound
// (up to a second), and it can mistake a repeated word. The script's own segments (the clips of a
// multi-voice story, or the user's `start | end | text` lines) are exact, so a clip's words must lie
// inside its segment. When whisper placed a segment's words early or late as a block, this moves the
// block into the segment (its internal spacing is usually right) and squeezes it if it is then too long.

const LEAD = 0.06; // a clip's first word starts a moment after the clip does
const TOLERANCE = 0.15;

/**
 * words:    [{ w, s, e, seg }], times replaced by whisper's where `fixed[i]`
 * segments: [{ start, end }], indexed by words[i].seg
 * Returns the number of segments that were moved. Words are changed in place.
 */
export function fitWordsToSegments(words, segments, fixed = []) {
  const groups = new Map();
  words.forEach((w, i) => {
    if (fixed[i] !== undefined && !fixed[i]) return; // estimated words already lie in their segment
    if (!groups.has(w.seg)) groups.set(w.seg, []);
    groups.get(w.seg).push(i);
  });
  let moved = 0;
  for (const [k, idx] of groups) {
    const seg = segments?.[k];
    if (!seg || !Number.isFinite(seg.start) || !Number.isFinite(seg.end) || !idx.length) continue;
    const first = words[idx[0]], last = words[idx[idx.length - 1]];
    if (first.s >= seg.start - TOLERANCE && last.e <= seg.end + TOLERANCE) continue;
    const a = seg.start + LEAD, shift = a - first.s;
    for (const i of idx) { words[i].s += shift; words[i].e += shift; }
    const b = seg.end - 0.02, over = words[idx[idx.length - 1]].e - b;
    if (over > 0) {
      const k2 = Math.max(0.2, (b - a) / (words[idx[idx.length - 1]].e - a));
      for (const i of idx) { words[i].s = a + (words[i].s - a) * k2; words[i].e = a + (words[i].e - a) * k2; }
    }
    moved++;
  }
  // words stay in order, whatever happened above
  for (let i = 1; i < words.length; i++) if (words[i].s < words[i - 1].s) { words[i].e += words[i - 1].s - words[i].s; words[i].s = words[i - 1].s; }
  return moved;
}

// Inside a clip, whisper also slips words across pauses: after a pause it starts the next word too early (it
// lights up while the voice is silent), and before one it can start a phrase late and stretch its last word over
// the silence. The voice's own speech spans (analysis.speech, or the looser analysis.voiced) show where each run
// of words really is. This splits the voice into chunks at pauses, gives each chunk a run of consecutive words
// (chosen for the whole voice at once: run length vs speech length, whisper's own times, pauses at punctuation),
// and stretches each chunk's words to start when its speech starts and end when it ends, keeping their spacing.
const MIN_PAUSE = 0.18; // shorter gaps are quiet consonants inside speech, not pauses (with tight `speech` spans)
const MIN_WORD = 0.1; // every word stays lit at least this long
const ONSET_LEAD = 0.05; // quiet onsets (an /f/, an /s/) sit below the voiced threshold: start a touch early
const ENDS_PHRASE = /[.,!?;:…،؛؟]["'»”’)]*$/u;
const HEARD_WEIGHT = 2; // per word: outweighs every other cost of a chunk
export const SHORTEST_HEARD = 0.3; // chunks shorter than this are not transcribed on their own (cli.mjs hearChunks)

/** The voice split into chunks at pauses (the same chunks fitWordsToSpeech uses): [{ start, end }]. */
export function speechChunks(voiced) {
  const chunks = [];
  for (const [s, e] of [...(voiced ?? [])].sort((x, y) => x[0] - y[0])) {
    const last = chunks[chunks.length - 1];
    if (last && s - last.end < MIN_PAUSE) last.end = Math.max(last.end, e);
    else chunks.push({ start: s, end: e });
  }
  return chunks;
}

const normWord = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

/**
 * Whisper on the whole voice can put a whole phrase in the wrong chunk (its times drift by a second or more),
 * so each chunk is also heard on its own. This matches those words to the script, in order.
 * words: the script's words [{ w }]; clips: [{ start, end, words: [{ w, s, e }] }] in order, word times absolute.
 * Returns one entry per script word: { s, e, chunk } (the clip's start) for a word heard in a clip, else null.
 */
export function hintsFromClips(words, clips) {
  // a word heard after the clip's speech has ended is whisper inventing a tail ("you", "Thank you."): not a hint
  const heard = clips.flatMap((c) => (c.words ?? []).filter((h) => !(h.s > c.end + 0.05)).map((h) => ({ ...h, chunk: c.start, n: normWord(h.w) }))).filter((h) => h.n);
  const A = words.map((w) => normWord(w.w)), B = heard.map((h) => h.n);
  const dp = Array.from({ length: A.length + 1 }, () => new Int32Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i][j] = A[i] && A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = new Array(A.length).fill(null);
  for (let i = 0, j = 0; i < A.length && j < B.length; ) {
    if (A[i] && A[i] === B[j]) { out[i] = { s: heard[j].s, e: heard[j].e, chunk: heard[j].chunk }; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/**
 * words:  [{ w, s, e }] in spoken order (changed in place)
 * voiced: [[start, end], …] speech spans, in seconds
 * segments: optional [{ start, end }], indexed by words[i].seg: each clip is fitted on its own, so no word
 *           leaves its clip (a caption must never show during another speaker's line)
 * hints:  optional, from hintsFromClips: which chunk each word was heard in on its own, and its time there.
 *         They outweigh whisper's whole-voice times when choosing each chunk's words.
 * Returns the number of chunks whose words were moved. Missing or empty `voiced` changes nothing.
 */
export function fitWordsToSpeech(words, voiced, segments, hints) {
  if (!Array.isArray(voiced) || !voiced.length || !words.length) return 0;
  if (Array.isArray(hints) && hints.length === words.length) words.forEach((w, i) => { if (hints[i]) Object.defineProperty(w, "_hint", { value: hints[i], enumerable: false, configurable: true }); });
  try { return fitBySegments(words, voiced, segments); }
  finally { for (const w of words) delete w._hint; }
}

function fitBySegments(words, voiced, segments) {
  if (!Array.isArray(segments) || !segments.length) return fitRun(words, voiced);
  const groups = new Map();
  words.forEach((w) => { const k = segments[w.seg] && Number.isFinite(segments[w.seg].start) ? w.seg : "none"; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(w); });
  let moved = 0;
  for (const [k, ws] of groups) {
    if (k === "none") { moved += fitRun(ws, voiced); continue; }
    const { start, end } = segments[k];
    const spans = voiced.filter(([a, b]) => b > start - 0.05 && a < end + 0.05).map(([a, b]) => [Math.max(a, start - 0.05), Math.min(b, end + 0.05)]);
    moved += fitRun(ws, spans); // words are shared objects: fitted in place
  }
  return moved;
}

function fitRun(words, voiced) {
  if (!Array.isArray(voiced) || !voiced.length || !words.length) return 0;
  const chunks = speechChunks(voiced);
  // the chunk each word was heard in when that chunk was transcribed on its own (-1: not heard)
  const heardIn = words.map((w) => {
    const h = w._hint;
    if (!h) return -1;
    // a clip's first word is often heard in the silence before it: place it by its clip, not its own start
    const t = Math.max(h.s, h.chunk ?? -Infinity) + 0.02;
    const k = chunks.findIndex((c) => t >= c.start - 0.06 && t < c.end + 0.05);
    // whisper puts the word in a chunk too short to be heard on its own: the clip may have invented it, so the
    // hint can't be checked against that chunk; trust neither and let the fit decide
    const own = chunks.findIndex((c) => w.s >= c.start - 0.1 && w.s < c.end + 0.05);
    if (own >= 0 && own !== k && chunks[own].end - chunks[own].start < SHORTEST_HEARD) return -1;
    return k;
  });
  // Which chunk each word belongs to. Each chunk gets a run of consecutive words (possibly none); the runs are
  // chosen together so that, over the whole voice, each run's length matches its speech, whisper's own times stay
  // close to the chunk, and pauses fall after punctuation where they can.
  const fit = (D, span) => Math.abs(Math.log(Math.max(0.05, D) / Math.max(0.05, span)));
  const N = words.length, K = chunks.length, MAX_RUN = 60;
  const cost = (k, a, b) => { // words a..b (inclusive) in chunk k; b < a means none
    const c = chunks[k], D = c.end - c.start;
    if (b < a) return D > 0.25 ? 1.5 : 0.05; // speech with no words is wrong; a click or breath may have none
    let e = 0; for (let i = a; i <= b; i++) e = Math.max(e, words[i].e);
    let x = fit(D, e - words[a].s) + 0.4 * (Math.abs(words[a].s - c.start) + Math.abs(e - c.end));
    // narration pauses at punctuation, unless whisper itself puts the pause right here: this word ends before the
    // silence and the next starts in it, and the next word doesn't end a phrase (a real mid-sentence pause,
    // like "Then … Egypt's")
    const nx = words[b + 1];
    const whisperPausesHere = nx && words[b].e <= c.end + 0.05 && nx.s >= c.end - 0.05 && !ENDS_PHRASE.test(nx.w);
    if (k < K - 1 && nx && !ENDS_PHRASE.test(words[b].w) && !whisperPausesHere) x += 0.4;
    // a word heard in another chunk (that chunk on its own) is almost surely misplaced here
    for (let i = a; i <= b; i++) if (heardIn[i] >= 0 && heardIn[i] !== k) x += HEARD_WEIGHT;
    return x;
  };
  const best = Array.from({ length: K + 1 }, () => new Float64Array(N + 1).fill(Infinity));
  const from = Array.from({ length: K + 1 }, () => new Int32Array(N + 1).fill(-1));
  best[0][0] = 0;
  for (let k = 0; k < K; k++) for (let i = 0; i <= N; i++) {
    if (best[k][i] === Infinity) continue;
    for (let j = i; j <= Math.min(N, i + MAX_RUN); j++) {
      const v = best[k][i] + cost(k, i, j - 1);
      if (v < best[k + 1][j]) { best[k + 1][j] = v; from[k + 1][j] = i; }
    }
  }
  if (best[K][N] === Infinity) return 0;
  const owner = new Array(N);
  for (let k = K, j = N; k > 0; k--) { const i = from[k][j]; for (let x = i; x < j; x++) owner[x] = k - 1; j = i; }
  // a one-syllable answer after a pause ("Yes.") can sit alone in a chunk too short to be heard on its own (and too
  // short to cost anything empty), so the fit hands it to the next chunk. Give it back: only an unheard word that
  // opens its chunk, after a word that ends a phrase, with an empty voiced chunk right before that whisper's own
  // time for the word overlaps (or whisper gave it no length at all)
  for (let x = 1; x < N; x++) {
    const k = owner[x];
    if (k < 1 || owner[x - 1] === k || owner[x - 1] === k - 1) continue;
    if (heardIn[x] !== -1 || !ENDS_PHRASE.test(words[x - 1].w)) continue;
    const c = chunks[k - 1];
    if (c.end - c.start < 0.15) continue;
    const untimed = words[x].e - words[x].s < 0.02, overlaps = words[x].s < c.end && words[x].e > c.start;
    if (!untimed && !overlaps) continue;
    owner[x] = k - 1;
    words[x].s = c.start;
    words[x].e = c.end;
  }
  let moved = 0;
  // inside a chunk, the times heard in the chunk on its own replace whisper's whole-voice ones; words it missed
  // are spread between their heard neighbours by length. Whisper starts a clip's first word in the silence
  // around it, so no word starts before its chunk does.
  const heardChunk = new Array(chunks.length).fill(false);
  for (let k = 0; k < chunks.length; k++) {
    const idx = owner.flatMap((o, i) => (o === k ? [i] : []));
    const got = idx.filter((i) => heardIn[i] === k);
    if (!idx.length || got.length < Math.max(1, idx.length / 2)) continue;
    // a clip that gave three or more words the same instant has no timing to offer: keep whisper's own (two words are
    // just squeezed, and the spreading below handles them)
    if (got.length > 2 && Math.max(...got.map((i) => words[i]._hint.s)) - Math.min(...got.map((i) => words[i]._hint.s)) < 0.05) continue;
    heardChunk[k] = true;
    moved++;
    const lo = Math.max(chunks[k].start - ONSET_LEAD, k ? chunks[k - 1].end : 0), hi = chunks[k].end;
    const before = idx.map((i) => [words[i].s, words[i].e]);
    // whisper's clip times run early at the clip's start (into the silence before it) and settle by its end, so
    // they are stretched from the chunk's real start, keeping their end (inside the chunk)
    const a = Math.min(...got.map((i) => words[i]._hint.s)), b = Math.max(...got.map((i) => words[i]._hint.e));
    const A = Math.max(lo, Math.min(a, hi - MIN_WORD)), B = Math.min(hi, Math.max(b, A + MIN_WORD * got.length));
    const map = (t) => (b - a > 0.05 ? A + ((t - a) * (B - A)) / (b - a) : A);
    for (const i of got) {
      const h = words[i]._hint;
      words[i].s = Math.min(hi, Math.max(lo, map(h.s)));
      words[i].e = Math.min(hi, Math.max(map(h.e), words[i].s + 0.05));
    }
    for (let q = 0; q < idx.length; ) {
      if (heardIn[idx[q]] === k) { q++; continue; }
      let r = q; while (r + 1 < idx.length && heardIn[idx[r + 1]] !== k) r++;
      const t0 = q > 0 ? words[idx[q - 1]].e : lo, t1 = r + 1 < idx.length ? words[idx[r + 1]].s : hi;
      const len = idx.slice(q, r + 1).map((i) => Math.max(1, normWord(words[i].w).length)), total = len.reduce((x, y) => x + y, 0);
      let t = t0;
      if (t1 - t0 > 0.02) for (let p = q; p <= r; p++) { words[idx[p]].s = t; t += ((t1 - t0) * len[p - q]) / total; words[idx[p]].e = t; }
      else for (let p = q; p <= r; p++) [words[idx[p]].s, words[idx[p]].e] = before[p];
      q = r + 1;
    }
  }
  for (let k = 0; k < chunks.length; k++) {
    const idx = owner.flatMap((o, i) => (o === k ? [i] : []));
    if (!idx.length || heardChunk[k]) continue; // heard on its own: its times are already right
    const a = words[idx[0]].s, b = Math.max(...idx.map((i) => words[i].e));
    const A = Math.max(chunks[k].start - ONSET_LEAD, k ? chunks[k - 1].end : 0), B = chunks[k].end;
    if (Math.abs(A - a) < 0.05 && Math.abs(B - b) < 0.1) continue;
    if (b - a < 0.05) continue;
    const scale = (B - A) / (b - a);
    // whisper squeezes a short phrase before a pause, so a chunk of a few words may need a big stretch
    const maxScale = idx.length <= 3 ? 5 : 2.5;
    if (scale < 0.3 || scale > maxScale || Math.abs(A - a) > 1.5 || Math.abs(B - b) > 1.5) continue; // not trusted: leave it
    for (const i of idx) { words[i].s = A + (words[i].s - a) * scale; words[i].e = A + (words[i].e - a) * scale; }
    moved++;
  }
  // whisper sometimes gives several words the same instant, so they never light up: give every word at least
  // MIN_WORD, pushing later words on and pulling them back from the chunk's end, never out of the chunk
  for (let k = 0; k < chunks.length; k++) {
    const idx = owner.flatMap((o, i) => (o === k ? [i] : []));
    if (idx.length < 2) continue;
    const lo = Math.max(chunks[k].start - ONSET_LEAD, k ? chunks[k - 1].end : 0), hi = chunks[k].end;
    if (hi - lo < MIN_WORD * idx.length) continue;
    // a bunch of words whisper squeezed together (each starting within 0.15 s of the last) share the time up to
    // the next word whisper did time, by length, instead of flashing by one after another
    for (let j = 0; j < idx.length; ) {
      let r = j; while (r + 1 < idx.length && words[idx[r + 1]].s - words[idx[r]].s < 0.15) r++;
      const n = r - j + 1, t0 = words[idx[j]].s, t1 = r + 1 < idx.length ? words[idx[r + 1]].s : Math.min(hi, Math.max(words[idx[r]].e, t0 + n * 0.25));
      if (n > 1 && (t1 - t0) / n > words[idx[r]].s - t0 + 0.01) {
        const len = idx.slice(j, r + 1).map((i) => Math.max(1, words[i].w.replace(/[^\p{L}\p{N}]/gu, "").length));
        const total = len.reduce((x, y) => x + y, 0);
        let t = t0;
        for (let q = j; q <= r; q++) { words[idx[q]].s = t; t += ((t1 - t0) * len[q - j]) / total; words[idx[q]].e = t; }
      }
      j = r + 1;
    }
    for (let j = 1; j < idx.length; j++) words[idx[j]].s = Math.max(words[idx[j]].s, words[idx[j - 1]].s + MIN_WORD);
    const last = idx.length - 1;
    words[idx[last]].s = Math.min(words[idx[last]].s, hi - MIN_WORD);
    for (let j = last - 1; j >= 0; j--) words[idx[j]].s = Math.max(lo, Math.min(words[idx[j]].s, words[idx[j + 1]].s - MIN_WORD));
    for (let j = 0; j < idx.length; j++) {
      const w = words[idx[j]], next = j < last ? words[idx[j + 1]].s : Infinity;
      w.e = Math.min(Math.max(w.e, w.s + MIN_WORD), next);
    }
  }
  return moved;
}
