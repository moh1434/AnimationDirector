// Makes the vertical Shorts covers (1080x1920) for the English and Arabic videos:
// a big title in the house header style over the opening shot (the embassy, the stamp and Wendy).
// Run from the repo root: node "projects/explainer/<this folder>/make-thumbnails.cjs"
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const HERE = __dirname;
const NAME = path.basename(HERE);
const ROOT = path.resolve(HERE, "..", "..", "..");
const pnpm = path.join(ROOT, "node_modules", ".pnpm");
const sharpDir = fs.readdirSync(pnpm).find((d) => d.startsWith("sharp@"));
const sharp = require(path.join(pnpm, sharpDir, "node_modules", "sharp"));

const C = { head: "#fbf0d7", accent: "#e6ac4c", ink: "#253638", teal: "#356e70", rule: "#cab58e" };
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const versions = [
  {
    lang: "en", video: path.join(HERE, "out", `${NAME}-shorts.mp4`), at: 5.2,
    out: path.join(HERE, "publishing", "en", "thumbnail.jpg"),
    kicker: "ISRAEL & IRAN", lines: ["Israel’s secret", "embassy", "in Iran"],
  },
  {
    lang: "ar", video: path.join(HERE + "-ar", "out", `${NAME}-ar-shorts.mp4`), at: 7.0,
    out: path.join(HERE + "-ar", "publishing", "youtube", "ar", "thumbnail.jpg"),
    kicker: "إسرائيل وإيران", lines: ["سفارة إسرائيل", "السرية", "في إيران"],
  },
];

(async () => {
  for (const v of versions) {
    const frame = path.join(path.dirname(v.out), "_frame.png");
    fs.mkdirSync(path.dirname(v.out), { recursive: true });
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(v.at), "-i", v.video, "-frames:v", "1", frame]);
    // the picture under the video's header: y 612 to the bottom
    const picture = await sharp(frame).extract({ left: 0, top: 612, width: 1080, height: 1308 }).png().toBuffer();
    const ar = v.lang === "ar";
    const font = ar ? "Tahoma, Arial, sans-serif" : "Georgia, serif";
    const x = ar ? 1000 : 80;
    const dir = ar ? ' direction="rtl" xml:lang="ar"' : "";
    const size = ar ? 116 : 112;
    const lineY = (i) => (ar ? 305 + i * 140 : 330 + i * 128); // Arabic needs more room between lines
    let head = `<rect width="1080" height="660" fill="${C.head}"/>`;
    head += `<rect x="${ar ? 1080 - 82 - 70 : 82}" y="150" width="70" height="12" fill="${C.accent}"/>`;
    head += `<text x="${ar ? 1080 - 175 : 175}" y="170" font-family="${ar ? font : "Arial, sans-serif"}" font-size="52" font-weight="700" fill="${C.teal}" text-anchor="start"${dir}>${esc(v.kicker)}</text>`;
    v.lines.forEach((l, i) => {
      head += `<text x="${x}" y="${lineY(i)}" font-family="${font}" font-size="${size}" font-weight="700" fill="${i === v.lines.length - 1 ? C.teal : C.ink}" text-anchor="start"${dir}>${esc(l)}</text>`;
    });
    head += `<path d="M80 630H1000" stroke="${C.rule}" stroke-width="4" stroke-linecap="round"/>`;
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="660">${head}</svg>`);
    await sharp({ create: { width: 1080, height: 1920, channels: 3, background: C.head } })
      .composite([{ input: picture, top: 652, left: 0 }, { input: svg, top: 0, left: 0 }])
      .jpeg({ quality: 92 }).toFile(v.out);
    fs.rmSync(frame);
    console.log("wrote", v.out);
  }
})();
