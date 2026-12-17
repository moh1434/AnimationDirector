import React, { useMemo, useRef, useLayoutEffect, useState, useId } from "react";
import { AbsoluteFill, Sequence, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, ENGINE } from "../story/engine";
import type { RenderProps, Scene } from "../story/types";
import { SceneView } from "./Scene";
import { Captions, groupWords } from "./Captions";
import { prog } from "../story/anim";
import { FONT, INK } from "../story/theme";
import { setCustomProps, resolveProp } from "../story/Props";
import { validateStoryMode } from "../story/story-mode.mjs";
import { validateAssets } from "../story/asset-validation";

/* ---------- fonts (bundled, offline) ---------- */
const FONT_FILES: [string, string, string][] = [
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-arabic-800-normal.woff2", "800"],
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-latin-800-normal.woff2", "800"],
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-arabic-700-normal.woff2", "700"],
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-latin-700-normal.woff2", "700"],
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-arabic-500-normal.woff2", "500"],
  ["Baloo Bhaijaan 2", "assets/fonts/baloo-bhaijaan-2-latin-500-normal.woff2", "500"],
  ["Lalezar", "assets/fonts/lalezar-arabic-400-normal.woff2", "400"],
  ["Lalezar", "assets/fonts/lalezar-latin-400-normal.woff2", "400"],
];
let fontsPromise: Promise<void> | null = null;
let fontsReady = false;
const loadFonts = () => {
  if (fontsPromise || typeof document === "undefined") return fontsPromise;
  fontsPromise = Promise.all(
    FONT_FILES.map(([fam, file, weight]) => {
      const ff = new FontFace(fam, `url(${staticFile(file)})`, { weight });
      return ff.load().then((f) => (document as any).fonts.add(f)).catch(() => null);
    }),
  ).then(() => { fontsReady = true; });
  return fontsPromise;
};

/** Holds the frame until the fonts are in, then re-renders once so text is measured with them. */
const useFonts = () => {
  const [ready, setReady] = useState(fontsReady);
  useLayoutEffect(() => {
    if (ready) return;
    const h = delayRender("fonts");
    (loadFonts() ?? Promise.resolve()).then(() => {
      setReady(true);
      requestAnimationFrame(() => continueRender(h));
    });
  }, [ready]);
  return ready;
};

import { MOTION } from "../story/motion";

/* ---------- transitions ---------- */
const TransitionWrap: React.FC<{ scene: Scene; next?: Scene; durFrames: number; W: number; H: number; td?: number; children: React.ReactNode }> = ({ scene, next, durFrames, W, H, td, children }) => {
  // storyboard.transitionDuration (seconds) slows every transition of one video; MOTION.transition is the default
  const T = td ?? MOTION.transition;
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // The outgoing scene remains underneath during this reveal. Never expose the root backdrop.
  // Each scene animates in over the one before it, and animates out under the one after it, so the
  // two halves of a transition meet (a whip or slide pushes the old picture out as the new one comes in).
  const kind = scene.transition && scene.transition !== "cut" ? scene.transition : null;
  const duration = Math.min(T, durFrames / fps * 0.4);
  const p = kind ? prog(f / fps, 0, duration, kind === "whip" ? "power3.inOut" : "power2.inOut") : 1;
  const nextKind = next?.transition && next.transition !== "cut" ? next.transition : null;
  const nextDuration = next ? Math.min(T, (next.end - next.start) * 0.4) : 0;
  const q = nextKind && f >= durFrames ? prog((f - durFrames) / fps, 0, nextDuration, nextKind === "whip" ? "power3.inOut" : "power2.inOut") : 0;
  const style: React.CSSProperties = {};
  const tf: string[] = [];
  let flash = 0, smear = 0;
  const smearId = "whip" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (kind && p < 1) {
    if (kind === "whip") { tf.push(`translateX(${(1 - p) * W}px)`); smear = Math.sin(p * Math.PI) * 26 * (W / 1080); }
    else if (kind === "slide") tf.push(`translateX(${(1 - p) * W}px)`);
    else if (kind === "zoom") { tf.push(`scale(${1.35 - 0.35 * p})`); style.opacity = Math.min(1, p * 1.6); }
    else if (kind === "iris") style.clipPath = `circle(${(p * 78).toFixed(2)}% at 50% 46%)`;
    else if (kind === "flash") { style.opacity = Math.min(1, p * 2.5); flash = Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.85; }
    else style.opacity = p;
  }
  if (q > 0) {
    if (nextKind === "whip") { tf.push(`translateX(${-q * W}px)`); smear = Math.sin(q * Math.PI) * 26 * (W / 1080); }
    else if (nextKind === "slide") tf.push(`translateX(${-q * W}px)`);
    else if (nextKind === "zoom") tf.push(`scale(${1 + q * 0.45})`);
  }
  if (tf.length) style.transform = tf.join(" ");
  if (smear > 0.5) style.filter = `url(#${smearId})`;
  return (
    <AbsoluteFill style={style}>
      {smear > 0.5 && (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={smearId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${smear.toFixed(1)} 0`} edgeMode="duplicate" />
          </filter>
        </svg>
      )}
      {children}
      {flash > 0.01 && <AbsoluteFill style={{ background: "#fff", opacity: flash, zIndex: 80 }} />}
    </AbsoluteFill>
  );
};

const Watermark: React.FC<{ text: string; W: number; H: number }> = ({ text, W, H }) => (
  <div style={{ position: "absolute", right: W * 0.025, top: H * 0.03, fontFamily: FONT.body, fontWeight: 800, fontSize: Math.min(W, H) * 0.03, color: "#fff", opacity: 0.85, WebkitTextStroke: `4px ${INK}`, paintOrder: "stroke fill", zIndex: 60 }}>{text}</div>
);

/** Layout audit: report the real on-screen box of every tagged element (read by `pnpm video check`). */
const useLayoutAudit = (enabled: boolean, frame: number, W: number, H: number) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    const rr = ref.current.getBoundingClientRect();
    // the page may be scaled; fall back to the element's layout size if the rect is degenerate
    const root = { left: rr.left, top: rr.top, width: rr.width > 1 ? rr.width : ref.current.offsetWidth || W };
    const k = W / root.width;
    const boxes: any[] = [];
    ref.current.querySelectorAll("[data-box]").forEach((el) => {
      const target = el.tagName.toLowerCase() === "svg" && el.firstElementChild ? el.firstElementChild : el;
      const r = (target as Element).getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      let fs = 0;
      if (!/^(char|prop|item)/.test(el.getAttribute("data-box") ?? "")) {
        // font size of the first real text in the element (ignores wrappers)
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        while ((n = w.nextNode())) if ((n.textContent ?? "").trim() && n.parentElement) { fs = parseFloat(getComputedStyle(n.parentElement).fontSize) * k || 0; break; }
      }
      const text = ((el as HTMLElement).innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      const bounds = (b: DOMRect) => ({ x0: (b.left - root.left) * k, y0: (b.top - root.top) * k, x1: (b.right - root.left) * k, y1: (b.bottom - root.top) * k });
      // A raised hand or emote makes a large, mostly empty union rectangle. Keep component
      // geometry for collision checks so a label beside the head is not mistaken for an overlap.
      const parts = (el.getAttribute("data-box") ?? "").startsWith("char")
        ? Array.from(el.querySelectorAll("path,ellipse,circle,rect,polygon,polyline,line,text"))
          .map((part) => part.getBoundingClientRect()).filter((b) => b.width > 1 && b.height > 1).map(bounds)
        : undefined;
      boxes.push({ kind: el.getAttribute("data-box"), ...bounds(r), fs, text, parts });
    });
    console.log("LAYOUT_AUDIT " + JSON.stringify({ frame, W, H, root: [rr.left, rr.top, rr.width, rr.height], boxes }));
  });
  return ref;
};

export const ExplainerVideo: React.FC<RenderProps & { audit?: boolean }> = (props) => {
  const fontsIn = useFonts();
  const { storyboard: sb, words = [], mouth = [], audio } = props;
  setCustomProps(sb.customProps);
  useMemo(() => {validateAssets(sb, resolveProp); validateStoryMode(sb);}, [sb]);
  const { width: W, height: H, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const time = frame / fps;
  const scenes = sb.scenes ?? [];
  const groups = useMemo(() => {
    const maxChars = sb.captions?.maxChars ?? (H > W ? 22 : 38);
    return groupWords(words, maxChars, scenes.map((s) => s.start));
  }, [words, scenes, W, H, sb.captions?.maxChars]);
  const activeScene = scenes.find((s, i) => frame >= Math.round(s.start * fps) && (i === scenes.length - 1 || frame < Math.round(scenes[i + 1].start * fps)));
  const captionsOn = sb.captions?.enabled ?? H > W;
  const showCaptions = captionsOn && activeScene?.layout !== "title" && !activeScene?.hideCaptions;
  const auditRef = useLayoutAudit(!!props.audit && fontsIn, frame, W, H);

  return (
    <AbsoluteFill ref={auditRef} style={{ background: "#111", fontFamily: FONT.body }}>
      {scenes.map((s, i) => {
        const from = Math.round(s.start * fps);
        const to = i < scenes.length - 1 ? Math.round(scenes[i + 1].start * fps) : Math.round(Math.max(s.end, sb.duration) * fps);
        const d = Math.max(1, to - from);
        return (
          <Sequence key={s.id ?? i} from={from} durationInFrames={d + (scenes[i+1]?.transition && scenes[i+1].transition !== "cut" ? Math.round(Math.min((sb as any).transitionDuration ?? MOTION.transition, ((scenes[i+1].end - scenes[i+1].start) * 0.4)) * fps) : 0)} name={`${i + 1}. ${s.layout ?? ""} ${(s.text ?? "").slice(0, 30)}`}>
            <TransitionWrap scene={s} next={scenes[i + 1]} durFrames={d} W={W} H={H} td={(sb as any).transitionDuration}>
              <SceneView scene={s} sb={sb} mouth={mouth} words={words} startFrame={from} index={i} W={W} H={H} captionsOn={captionsOn && !s.hideCaptions} />
            </TransitionWrap>
          </Sequence>
        );
      })}
      {showCaptions && <Captions sb={{ ...sb, captions: { ...(sb.captions ?? {}), enabled: true } }} words={words} time={time} W={W} H={H} groups={groups} />}
      {sb.watermark && <Watermark text={sb.watermark} W={W} H={H} />}
      {audio && ENGINE === "remotion" && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

export const FORMATS = {
  youtube: { width: 1920, height: 1080 },
  shorts: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};
