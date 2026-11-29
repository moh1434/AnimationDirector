# Caption timing

Captions light each word while Wendy says it. The pipeline measures the word times. Your job is to give it the final voice, check the result, and place every timed thing on those times. Follow these steps in order for every video.

## 1. Before planning

- **Whisper must be on.** `.env` has `WHISPER_PATH="../whisper.cpp/"` and `large-v3-turbo` for both languages. That folder holds the GPU (CUDA) build, so a 1–2 minute voice takes 20–30 seconds. If `plan` warns that word times are *estimated*, fix whisper first. Estimated times are not good enough for a delivered video.
- **Plan only from the final voice.** Any change to the recording (a replaced word, a new take, a splice) changes the times. Plan again afterwards.

## 2. Plan, then check

```
pnpm video plan <project> --skip-enhance
node pipeline/check-word-times.mjs <project>
```

`plan` writes the word times to `build/analysis.json` and what each speech chunk was heard to say to `build/chunks.json`. The check must print `✔ Caption times follow the voice.` If it lists problems, stop and fix the cause (see section 6). Don't direct a storyboard on wrong times.

How the times are made, so you know what to trust:
1. The voice is split into **speech chunks** at every pause of 0.18 s or more. A breath far quieter than the speech around it counts as a pause too.
2. Whisper hears the whole voice, and it also hears **each chunk on its own**. The whole-voice times can drift a whole phrase into the wrong chunk (up to 1.5 s off). The per-chunk hearing decides which chunk each word belongs to, and its time inside that chunk.
3. Every word is lit for at least 0.1 s, never starts in a pause, and never runs across one.

## 3. Direct on the measured times

- Take every time from `build/analysis.json` → `words` (`s` = start, `e` = end). Don't take it from the script, `whisper.json`, `chunks.json` or a guess.
- **A scene cut goes 0.05 s before the first word of the new scene.** Never cut inside a word.
- A prop, label or move that appears "on a word" uses that word's `s`. Inside a scene, cues are relative to the scene's start.
- A label meant to be read needs time. Bring it in early enough that it is on screen for at least about 0.6 s before the next cut.
- Don't edit `analysis.json` by hand. If a time sounds wrong, check it by ear (section 6) and fix the pipeline, not the data.

## 4. Caption settings

These values are for **9:16 explainer Shorts with a two-line header panel** (the Iran–Israel videos). Other projects keep their own `captions` values. For example, the Arabic landscape Iran–America video uses `fontSize` 38, and the family series uses the default pop style.

```json
"captions": { "enabled": true, "style": "box", "fontSize": 54, "maxChars": 28, "position": 0.128 }
```

- `maxChars` is about 4–5 words: **28** for English, **26** for Arabic (longer words). The caption band is 880 px wide, and longer groups wrap to two lines.
- `fontSize` is the real font size. The box, its padding and the line breaks follow it.
- `position` 0.128 sits under a two-line header (the header panel runs from 0 to 612 px). Use a different value only if the header layout changes.
- Set `hideCaptions: true` on a scene where a caption would cover an important label, name or date ([Explainer mode](EXPLAINER_MODE.md#captions-and-character-layering)).

## 5. Check the render

1. `pnpm video validate <project>`, `pnpm video check <project> --format shorts`, then `pnpm video make <project> --format shorts` and the [final pass](.claude/skills/final-pass/SKILL.md).
2. Look at frames of the caption band around a few pauses. **The last word before a pause stays lit through the silence. The first word after it lights when Wendy starts it, not during the silence.** Also look at the first second after each scene cut.
3. The `.srt` next to the MP4 uses the same times.

## 6. When a time looks wrong

- **Confirm by ear before changing anything.** Cut the voice slice in question, with 0.5 s of silence around it, and transcribe just that slice with whisper. "Which words are in 16.0–17.25 s?" has a reliable answer. A time taken from the loudness curve or from whisper's whole-voice output is not proof. Both have been wrong here by up to a second. In PowerShell, from the project folder (`-l ar` for Arabic):

  ```powershell
  ffmpeg -v error -y -ss 16.0 -to 17.25 -i build\voice16k.wav -af "adelay=500:all=1,apad=pad_dur=0.5" -ar 16000 -ac 1 $env:TEMP\slice.wav
  & "..\..\..\..\whisper.cpp\build\bin\Release\whisper-cli.exe" -m "..\..\..\..\whisper.cpp\models\ggml-large-v3-turbo.bin" -f $env:TEMP\slice.wav -l en -nt -np
  ```

  A slice that starts or ends inside a word gives a garbled word at that edge, which is itself a clue. Silence often comes back as `Thank you.`.
- Small differences inside one phrase (0.1–0.2 s) are normal whisper variation. A word on the wrong side of a pause is a real problem: report it, and fix it in `pipeline/word-fit.mjs` with a test in `pipeline/word-fit.test.mjs`.
- A whisper clip may "hear" words in silence (`Thank you.`, `you`, `تمام.`). The pipeline and the check both ignore words heard after a clip's speech ends.

## 7. Re-timing an existing storyboard

Projects planned before 2026-11-29 have older word times (their `analysis.json` has no `speech` spans, and the check says so). Planning one again moves its words, and its hand-made scene cuts then sit on the old times. Before re-planning:

1. Back up `build/analysis.json` and `storyboard.json` **as a pair**.
2. Delete only `build/analysis.json` and run `plan`. Never use `--replan` on an authored storyboard: it rebuilds it.
3. For each cut, find the word it was placed before in the old analysis. Move the cut to 0.05 s before the same word's new start, and keep that scene's cues at the same absolute times.
4. Map other cues through the old→new word starts. Then run `validate`: overlapping move steps are fixed by shortening the earlier step.
5. Re-derive the chapter times in `publishing/` from the new scene starts.
