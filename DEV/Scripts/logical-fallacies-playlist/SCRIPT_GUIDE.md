# Writing an episode of Think Like Wendy · فكر مثل ويندي
> **TEMPORARY: English only (the user, 2026-12-04).** For now, write the script, make the voice and make the video in **English only**: leave out `# TITLE AR`, `# SHIELD AR` and the `## العربية` section, and make no `-ar` project. The Arabic version is made later from a finished English episode, and **only when the user asks for it**. Until the user lifts this note, it overrides "Two versions, one episode" and the Arabic parts of the file format below. Episode 1 already has an Arabic script and an Arabic voice take; leave them unused until the user asks.


The episode list, example ideas, future ideas and the list of episodes already made are in [PLAYLIST.md](PLAYLIST.md). The user's decisions are at the end of this guide.

Each episode is one file in `scripts/`, named by its number and English title, for example `scripts/06-bandwagon.md`. The file holds one beat sheet and two scripts, Arabic and US English.

## The most important rule

**One idea per episode, told as a story before any definition.** Never explain two fallacies in one video. Viewers remember the scene and forget the definition.

## The six stages

The target length is **60–90 s** (the user's choice, 2026-12-04). The times below are for an episode of about 85 s. Keep the scene tight: completion rate still matters.

**Length is a target, not a limit.** The only hard limit is **under 3 minutes** (the user, 2026-12-04). Word counts and the times in `# WORDS` are estimates; the real length comes from the voice. Never cut a beat or make the voice faster only to reach 90 s.

| Time | Stage | What it does |
|---|---|---|
| 0–3 s | Hook | A situation or line the viewer knows ("Send this to everyone you love!"). It is **on screen as text from the first frame**, because many people watch muted. |
| 3–25 s | Short scene | A recurring character falls into the trap, or uses it on someone. Either way it works: someone believes it, buys it or gives in. |
| 25–35 s | Naming | The fallacy's name in Arabic and English, plus one plain sentence that defines it. |
| 35–55 s | Explanation | Why it works on us (belonging, fear, guilt, a shortcut that's often right), then why it's wrong. Include the **limit** from PLAYLIST.md wherever the episode has one. |
| 55–75 s | Shield question | One question viewers ask themselves when they meet it. It is on screen as a card as well as spoken. |
| last ~10 s | Quiz | A quick second example from the *other* life stage, then "Where's the fallacy? Write it in the comments." Never "save" or "share": comments keep viewers engaged and test their understanding. |

**Life stages:** the main scene comes from one stage and the quiz from the other:
- school, ages 15–18;
- work and money, ages 19–25.

That way every viewer sees themselves in every episode. PLAYLIST.md marks which stage each episode uses: school scenes are peer pressure, parents, exams and influencers; work-and-money scenes are loans, ads, "investment opportunities" and the first job.

**Word budget for each version:**

| Version | Speed | Words for 60–90 s |
|---|---|---|
| English | About 3 words a second (the Iran–Israel explainer: 297 words in 97 s) | 180–270 words |
| Arabic | About 1.7 words a second, measured on the Iran–Israel Arabic voice (257 words in 153 s) | 100–150 words |

These budgets are guides for the first draft. Measure the first Arabic episode and correct the Arabic range.

## Characters

- **Wendy** is the main character and **the only voice**. She says every line, including what the other characters say in the examples.
- **The recurring friends** are Ryan and Noah (boys), and Layla, Sara and Lina (girls). Arabic verbs and pronouns follow their gender. Their names work in Arabic and English, and they stay the same in both versions. They appear only in the examples and never speak: Wendy tells what they say ("Ryan's friend tells him: 'Everyone bought one.'"), and the line can also appear on screen as a speech bubble or kinetic text. Recurring characters build attachment and make the series feel like one world.
- A family member is named by role (Mom, Dad, her brother). Draw them once and reuse them.

## Examples

- Everyday situations the audience has really met: school, exams, friends, parents and siblings, the first job, salary, installments, ads, group chats. The test: would a 15–25-year-old recognize it from their own life?
- **Invented, never real:** no real posts, accounts, people or brands as examples of deception. Invented posts, headlines, ads and charts are fine (season 5 depends on them), as long as they feel realistic.
- **No politics, religion or specific groups,** especially early on. A viewer who rejects the example never hears the idea.
- **Protection, not winning.** The aim is to recognize pressure and respond calmly and respectfully, never to beat parents or friends. When a parent or friend uses the fallacy, the character's reply stays kind. A series that turns kids against their families loses the parents, who can promote it or block it.
- **Accuracy and fairness:** many of these are not always fallacies. Say the limit in the episode, for example a doctor within their specialty, or a tradition that survived because it works. Otherwise viewers learn blind skepticism, not critical thinking.
- Make some episodes "family-group friendly": a young viewer should want to send them to the family WhatsApp group.

## Two versions, one episode

- **The US version is an adaptation, not a translation.** It keeps the same fallacy, structure, situation and artwork. Only the details are American, and the Arabic version's details are from the Arab world.
- Because the artwork is shared, both versions keep the **same situation**. They localize the words, currency, the look of messages and apps, the kind of school and one-off names. A situation that does not exist in one country is replaced in both versions.
- Write both versions from the same beat sheet, at the same time. (Paused for now: see the English-only note at the top.)
- Mark everything that differs between the versions in the beat sheet, such as currency, the look of a message or the kind of school. These become variables in the project: `translations.json` for on-screen text, and a scene element for each one that changes. That way the second version costs little.
- **Language: clear and easy.** What matters is that the idea comes across simply. Arabic is plain Modern Standard Arabic, as in the Iran explainers, with short sentences and common words. Simple and friendly in English.
- In English use American spelling and words (Mom, apartment, line), so the voice and the captions agree.
- Write numbers the way they should be said.

## On screen (Instagram Reels)

- Every episode is made to be watched vertically and without sound first, and to be saved and shared.
- 9:16, 1080×1920. Render with `--format shorts`.
- **Safe zone:** keep important text away from the bottom and the right edge, where the like and comment buttons and the account name sit. Check every card and caption in the stills from `pnpm video check`.
- **Captions are always burned in.** The pipeline's captions start with Wendy's voice, so the hook also needs its own text card at frame 0.
- **The cover is the same design on every episode:** number, fallacy name and icon, so the profile grid reads as a set of cards.
- **The shield card looks and sounds the same in every episode** (same shape, animation and sound effect); only the question changes, so viewers learn to expect it.
- **Optional:** a carousel summary card per season, with each fallacy and its shield question.

## File format

```
# STATUS: draft
# NUMBER: 6
# SEASON: 2, The crowd and authority
# TITLE EN: Bandwagon
# TITLE AR: الاحتكام إلى الجموع
# STAGES: scene school, quiz work
# CAST: wendy, ryan, noah
# SHIELD EN: If nobody else were doing it, would I still be convinced by the same reason?
# SHIELD AR: لو لم يفعلها أحد غيري، هل كنت سأقتنع بالسبب نفسه؟
# LIMIT: popularity can be a weak clue, but it is never proof
# QUIZ ANSWER: bandwagon (for the pinned comment)
# COVER: 06 · Bandwagon · icon: crowd
# DIFFERS: currency (dollars / local), phone brand left generic, …
# SOURCES: only for facts and numbers, or "none needed"
# WORDS: EN 190 (about 63 s) · AR 105 (about 62 s)

## Beats

[Hook] … [Scene] … [Naming] … [Explanation] … [Shield] … [Quiz] … one line each, shared by both versions.

## English (US)

[Hook]
One paragraph per spoken line. Each paragraph becomes one line in tts.json.

> On screen: what the picture shows during that line, in one sentence.

## العربية

[Hook]
…
```

Everything spoken is Wendy's narration. `[Stage]` labels and `> On screen:` lines are not spoken.

## Example: the six stages in about a minute

This is the user's illustration of the template, not a planned episode. Wendy says every line.

- **[Hook]** "All my friends have one, so why don't I?"
- **[Scene]** Ryan wants to buy a phone on installments he can't afford. His friend tells him: "Everyone bought one, don't be left behind." Meanwhile the news says: "A million people have tried this magic slimming drink!"
- **[Naming]** This is called the **bandwagon fallacy**: treating something as true or good just because many people do it.
- **[Why does it work?]** Our brains love belonging, and we fear being left alone. But a crowd doesn't turn a mistake into a truth. Millions of people once believed things that were later proven wrong.
- **[Shield question]** Ask yourself: **"If nobody else were doing it, would I still be convinced by the same reason?"**
- **[Quiz]** "This restaurant is always crowded, so its food must be the best in the city." What's the name of the fallacy? Write it in the comments.

The style suits simple characters and kinetic typography: the quoted lines and the shield question appear as moving text.

## Before and after

- A script starts as `# STATUS: draft`. Only the user changes it to `# STATUS: approved`. Only then is it voiced ([AGENTS.md](../../../AGENTS.md)).
- After approval, follow [Explainer mode](../../../EXPLAINER_MODE.md) and [Caption timing](../../../CAPTION_TIMING.md). Each version is its own project, for example `projects/explainer/06-bandwagon` and `06-bandwagon-ar`.

## Decided by the user (2026-12-04)

- Length: aim for 60–90 s; the hard limit is under 3 minutes, and script timings are only estimates.
- Both versions keep the same situation and artwork, and localize the details.
- Arabic is clear, easy Modern Standard Arabic.
- Wendy is the only voice; the other characters never speak.
- The recurring names (Ryan, Noah, Layla, Sara, Lina) stay the same in both versions, and only one-off names are localized.
