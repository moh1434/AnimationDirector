// Writes storyboard.json for the Iran–Israel periphery explainer.
// NOTE (2026-11-29): storyboard.json was re-timed to the corrected word times (pipeline/word-fit.mjs fitWordsToSpeech).
// The times below are the old ones; running this again would bring back the caption/cut drift. Edit storyboard.json instead.
const fs = require("fs");
const path = require("path");
const dir = process.argv[2];
const file = path.join(dir, "storyboard.json");
const old = JSON.parse(fs.readFileSync(file, "utf8"));

const lock = { zoom: [1, 1], drift: false };
const still = (z0 = 1, z1 = 1.03, focus) => ({ zoom: [z0, z1], drift: false, ...(focus ? { focus } : {}) });
const bg = (n) => ({ type: "image", image: `art/${n}.svg` });
const host = (o) => ({ who: "host", facing: "left", enter: "fade", ...o });
let n = 0;
const S = (start, end, image, o = {}) => ({
  id: o.id || `s${++n}-${image}`, start, end, layout: "free", bg: bg(image), speaker: o.speaker || "none",
  characters: o.characters || [], actions: o.actions || [], props: o.props || [], texts: o.texts || [],
  light: "none", transition: o.transition || "fade", camera: o.camera || still(), ...(o.hideCaptions ? { hideCaptions: true } : {}),
});

// map points (from make-art.py)
const P = { turkey: [0.2568, 0.3837], ethiopia: [0.3919, 0.823], iran: [0.7973, 0.481], israel: [0.2676, 0.519] };
const arc = [[0.7432, 0.5007], [0.6264, 0.4687], [0.5095, 0.461], [0.3926, 0.4778], [0.2757, 0.519]];
const lift = 0.035;
const along = (pts, at, dur) => pts.slice(1).map((p, i) => ({ at: +(at + (i * dur) / (pts.length - 1)).toFixed(2), duration: +((dur / (pts.length - 1)) * 0.95).toFixed(2), x: p[0], y: p[1] - lift, facing: "keep", ease: "linear" }));
const rev = [...arc].reverse();

const scenes = [
  // HOOK
  S(0, 5.74, "embassy-hook", {
    transition: "cut", camera: still(1, 1.035),
    props: [{ name: "stamp_not_exist", x: 0.63, y: 0.735, size: 0.3, enter: "pop", motion: "none", at: "@Officially" }],
    characters: [host({ x: 0.16, y: 0.97, size: 0.34, pose: "shrug", expression: "smug", facing: "right", at: "@Officially" })],
    speaker: "host",
  }),
  // THE PROBLEM
  S(5.74, 9.4, "map-1948", { camera: still(1, 1.03) }),
  S(9.4, 16.86, "map-nasser", {
    camera: still(1.03, 1.03),
    characters: [{ who: "nasser", x: 0.2, y: 0.97, size: 0.38, pose: "explain", expression: "determined", facing: "right", enter: "fade", at: "@Gamal" }],
    actions: [{ who: "nasser", at: "@uniting", pose: "fist", expression: "proud" }],
    texts: [{ text: "ARAB NATIONALISM", style: "label", at: "@nationalism", x: 0.62, y: 0.69 }],
  }),
  // THE IDEA
  S(16.86, 21.56, "bengurion-office", {
    camera: still(1, 1.04),
    characters: [{ who: "bengurion", x: 0.34, y: 0.97, size: 0.72, pose: "think", expression: "thinking", facing: "right", enter: "none", emote: "idea", emoteAt: "@plan" }],
    actions: [{ who: "bengurion", at: "@plan", pose: "point_up", expression: "determined" }],
  }),
  S(21.56, 23.3, "map-inner", { camera: lock }),
  S(23.3, 31.7, "map-outer", {
    camera: lock, transition: "fade",
    props: [
      { name: "check", x: P.turkey[0], y: P.turkey[1] - 0.045, size: 0.09, enter: "pop", motion: "none", at: "@Turkey" },
      { name: "check", x: P.ethiopia[0], y: P.ethiopia[1] - 0.045, size: 0.09, enter: "pop", motion: "none", at: "@Ethiopia" },
      { name: "check", x: P.iran[0], y: P.iran[1] - 0.05, size: 0.13, enter: "pop", motion: "pulse", at: "@Iran" },
    ],
  }),
  S(31.7, 34.17, "map-doctrine", {
    camera: lock, speaker: "host",
    characters: [host({ x: 0.11, y: 0.97, size: 0.3, pose: "point", expression: "happy", facing: "right", at: 0.1 })],
  }),
  // THE PARTNER
  S(34.17, 37.98, "shah-palace", {
    camera: still(1, 1.035),
    characters: [{ who: "shah", x: 0.3, y: 0.97, size: 0.72, pose: "idle", expression: "thinking", facing: "right", enter: "none", emote: "exclaim", emoteAt: "@threat" }],
    actions: [{ who: "shah", at: "@Nasser", expression: "worried" }],
  }),
  S(37.98, 42.36, "shah-palace", {
    id: "s8b-shah-recognizes", transition: "cut", camera: still(1.035, 1.035),
    characters: [{ who: "shah", x: 0.3, y: 0.97, size: 0.72, pose: "idle", expression: "neutral", facing: "right", enter: "none" }],
    actions: [{ who: "shah", at: "@recognized", pose: "present", expression: "smug" }],
    props: [
      { name: "scroll", x: 0.77, y: 0.55, size: 0.22, enter: "pop", motion: "none", at: "@recognized", label: "Israel: yes" },
      { name: "stamp_not_exist", x: 0.77, y: 0.56, size: 0.3, enter: "pop", motion: "none", at: "@officially" },
    ],
  }),
  S(42.36, 47.2, "embassy-mission", { camera: still(1, 1.035), props: [{ name: "magnifier", x: 0.43, y: 0.585, size: 0.16, enter: "pop", motion: "none", at: "@mission" }] }),
  // THE ALLIANCE
  S(47.2, 53.22, "trident-file", {
    camera: lock,
    props: [
      { name: "dagger", x: 0.264, y: 0.6, size: 0.3, rotate: -14, enter: "pop", motion: "none", at: "@Israel", move: [{ at: "@pact", duration: 0.7, x: 0.42, y: 0.6, facing: "keep", ease: "power2.out" }] },
      { name: "dagger", x: 0.5, y: 0.59, size: 0.32, enter: "pop", motion: "none", at: "@Iran" },
      { name: "dagger", x: 0.736, y: 0.6, size: 0.3, rotate: 14, enter: "pop", motion: "none", at: "@Turkey", move: [{ at: "@pact", duration: 0.7, x: 0.58, y: 0.6, facing: "keep", ease: "power2.out" }] },
    ],
    texts: [{ text: "TRIDENT", style: "big", at: "@called", x: 0.5, y: 0.745 }],
  }),
  S(53.22, 57.11, "trident-file", {
    id: "s10b-trident-shared", transition: "cut", camera: lock,
    props: [
      { name: "dagger", x: 0.42, y: 0.6, size: 0.3, rotate: -14, enter: "none", motion: "none", at: 0 },
      { name: "dagger", x: 0.5, y: 0.59, size: 0.32, enter: "none", motion: "none", at: 0 },
      { name: "dagger", x: 0.58, y: 0.6, size: 0.3, rotate: 14, enter: "none", motion: "none", at: 0 },
      { name: "eye", x: 0.18, y: 0.76, size: 0.13, enter: "pop", motion: "none", at: "@spies" },
      { name: "lock", x: 0.5, y: 0.76, size: 0.13, enter: "pop", motion: "none", at: "@secrets" },
      { name: "target", x: 0.82, y: 0.76, size: 0.13, enter: "pop", motion: "none", at: "@joint" },
    ],
  }),
  // THE COOPERATION
  S(57.11, 63.14, "map-trade", {
    camera: lock,
    props: [
      { name: "barrel", x: arc[0][0], y: arc[0][1] - lift, size: 0.09, enter: "pop", motion: "none", at: 0.05, label: "Oil", out: "@farming", move: along(arc.slice(0, 4), 0.6, 1.8) },
      { name: "tractor", x: arc[4][0], y: arc[4][1] + 0.03, size: 0.1, enter: "pop", motion: "none", at: "@farming", move: along(rev, 3.9, 1.9).map((m) => ({ ...m, y: m.y + lift + 0.03 })) },
      { name: "shield", x: arc[4][0], y: arc[4][1] - lift, size: 0.08, enter: "pop", motion: "none", at: "@military", move: along(rev, 4.5, 1.6) },
    ],
  }),
  S(63.14, 67.03, "map-cows", {
    camera: lock,
    props: [
      { name: "plane", x: arc[4][0], y: arc[4][1] - 0.06, size: 0.15, enter: "pop", motion: "none", at: "@Israel", move: along(rev, 2.1, 1.7).map((m) => ({ ...m, y: m.y - 0.025 })) },
      { name: "cow", x: arc[4][0], y: arc[4][1] - 0.105, size: 0.1, enter: "pop", motion: "none", at: "@flew", move: along(rev, 2.1, 1.7).map((m) => ({ ...m, y: m.y - 0.07 })) },
    ],
  }),
  // THE SHADOW WAR
  S(67.03, 71.37, "kurds-iraq", {
    camera: lock, speaker: "host",
    characters: [host({ x: 0.2, y: 0.97, size: 0.34, pose: "explain", expression: "excited", facing: "right", at: 0.1, emote: "exclaim", emoteAt: "@boldest" })],
  }),
  S(71.37, 74.67, "kurds-rebels", { camera: lock }),
  S(74.67, 77.44, "kurds-route", { camera: lock }),
  // THE CRACKS
  S(77.44, 82.15, "algiers-1975", {
    camera: still(1, 1.03),
    characters: [
      { who: "shah", x: 0.3, y: 0.97, size: 0.62, pose: "idle", expression: "neutral", facing: "right", enter: "none" },
      { who: "saddam", x: 0.7, y: 0.97, size: 0.62, pose: "idle", expression: "smug", facing: "left", enter: "fade", at: "@Saddam" },
    ],
    actions: [{ who: "shah", at: "@deal", pose: "present", expression: "happy" }],
    props: [{ name: "handshake", x: 0.5, y: 0.74, size: 0.22, enter: "pop", motion: "none", at: "@Hussein" }],
  }),
  S(82.15, 82.75, "kurds-route", { id: "s16b-route-held", camera: lock }),
  S(82.75, 85.49, "kurds-dropped", {
    camera: lock, speaker: "host",
    characters: [host({ x: 0.2, y: 0.97, size: 0.34, pose: "cross", expression: "angry", facing: "right", at: "@Israel", emote: "anger", emoteAt: "@betrayal" })],
  }),
  // THE END
  S(85.49, 89.47, "embassy-1979", {
    transition: "flash", camera: { zoom: [1, 1.04], drift: false, shake: [0.05, "@revolution", "@swept"] },
    texts: [{ text: "1979", style: "big", at: 0.05, x: 0.5, y: 0.42 }],
  }),
  S(89.47, 94.25, "embassy-ties", {
    camera: still(1, 1.03),
    props: [
      { name: "cross", x: 0.432, y: 0.567, size: 0.1, enter: "pop", motion: "none", at: "@cut" },
      { name: "stamp_not_exist", x: 0.63, y: 0.735, size: 0.3, enter: "pop", motion: "none", at: "@officially" },
    ],
  }),
  S(94.25, 95.65, "embassy-closed", { camera: still(1.03, 1.03), props: [{ name: "stamp_not_exist", x: 0.63, y: 0.735, size: 0.3, enter: "none", motion: "none", at: 0 }] }),
  S(95.65, 97.56, "embassy-palestine", { camera: still(1.03, 1.06) }),
];

// scene texts from the brief's words

const out = {
  version: 1, title: old.title, language: "en", fps: 30, duration: old.duration,
  cast: {
    host: { preset: "wendy" },
    shah: { preset: "boss", look: { build: "adult", head: "square", eyes: "iris", hair: "side", hairColor: "#7d817b", skin: "#dbb091", shirt: "#3e514d", outfit: "suit", accessory: "medal" } },
    nasser: { preset: "boss", look: { build: "adult", head: "square", eyes: "iris", hair: "side", hairColor: "#2f2c2a", skin: "#c99a74", shirt: "#4a4e57", outfit: "suit", accessory: "tie", facial: "mustache" } },
    bengurion: { preset: "grandpa", look: { build: "adult", head: "round", eyes: "iris", hair: "bald", hairColor: "#f1eee8", skin: "#e8bf9c", shirt: "#c9b48a", outfit: "shirt" } },
    saddam: { preset: "boss", look: { build: "adult", head: "oval", eyes: "iris", hair: "side", hairColor: "#1f1c1b", skin: "#c48f68", shirt: "#565b4a", outfit: "suit", accessory: "tie", facial: "mustache" } },
  },
  directedBy: "Wendy explainer production",
  scenes,
  inputsHash: JSON.parse(fs.readFileSync(path.join(dir, "build", "analysis.json"), "utf8")).inputsHash, // the voice the scenes were timed to
  captionsByFormat: { shorts: true },
  endHold: 1.2,
  captions: { enabled: true, style: "box", fontSize: 54, maxChars: 19, position: 0.128 },
};
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log(scenes.length, "scenes");
