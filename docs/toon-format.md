# Toon format: "story with a twist" vertical Shorts (research + wiring plan)

Written 2026-12-07. Status: **prompts and style bible drafted, not wired into the pipeline yet.**

| File | Role |
|---|---|
| `src/yt_auto/prompts/toon_writer.md` | Script writer (claude -p, JSON out), same `$placeholders` as `film_writer.md` |
| `film/TOON.md` | Toon Bible: look, cast, camera, timing, captions, sound, CPU render budget, review |
| `src/yt_auto/prompts/toon_director.md` | Headless Claude Code director that builds `src/toons/<slug>/` |

## 1. What the reference channel does (@RicksClips3000, studied 2026-12-07)

- ~234k subscribers. Two eras: until ~Sep 2026, voice-over dubs of web comics (credited artists);
  from Oct 2026, original narrated "true story with a twist" cartoons, which exploded
  (e.g. 15M, 11M, 6.9M views on single Shorts; the 15 newest originals reportedly 167M views in total).
- Length 31-68 s, median ~64 s. 9:16, 30 fps, mastered to -14 LUFS.
- Look: flat 2D round-head stick characters with thick outlines (cards) inside lit 3D toon sets
  (warm key, violet-blue shade), low wide camera that glides constantly, almost no hard cuts.
  1-2 word captions, bold white with dark stroke, centre-low.
- Script (from transcripts): hook stating the strange act as fact → setup with one number → a
  sarcastic doubter quote → 3 escalations with a joke → "You see," mechanism through an everyday
  analogy → payoff that lands on the doubter, ends on the last word (loops). ~3.7 words/s.
- How it's made (third-party analyses): mostly **code**, not AI images: Claude writes the script,
  three.js/Blender sets, Canvas2D character cutouts, word-timed captions from Whisper, code-placed SFX.
  This is why it fits our Remotion + Claude Code director pipeline.

## 2. What we keep vs change

Keep (genre conventions, free to use): 2D cards in 3D sets, the beat formula, constant camera motion,
word-timed captions, a fast storyteller voice.
Make our own: the cast design ("Errata toons": the channel's IK stick skeleton in colour, cream heads,
brow-driven faces), the red-accent "red object" holding the trick (Errata's brand), every story,
the voice (original synthetic), all sound (code-made). No downloaded frames, no traced characters.

## 3. Wiring plan

1. **One-time kit (interactive session, not headless):** `npm i three @remotion/three@4.0.545 @types/three`
   in `film/`; build `src/toon/` (stage, light presets, inverted-hull ink, sky/clouds/particles,
   Canvas2D card painter with poses + 14 faces, camera rig with creep/glide/whip/shake, `ToonCaptions`);
   hand-make ONE reference Short in `src/toons/<reference>/` to set the quality bar (the Enigma lesson);
   add the `{/* TOONS (yt-auto's toon builder ...` marker to `src/Root.tsx`;
   `Config.setChromiumOpenGlRenderer("angle")` in `remotion.config.ts` (CI passes `--gl=swangle`).
2. **Voice:** a new original reference `tools/voice/refs/storyteller.wav` (Kokoro, e.g. `am_puck` or
   `am_michael`, energetic), Chatterbox with higher exaggeration (~0.65) and tempo ~1.1, pauses
   0.05-0.15 s, target 3.6-3.8 words/s. Write `public/voice/<slug>.words.json` with
   `captions.line_word_timings` (script words, Whisper-placed).
3. **`src/yt_auto/toon.py` → `build_toon`:** reuse film.py stages (write_script with `toon_writer`,
   precheck, voice, `stage_direct` with `toon_director` + `$cast/$sets/$red_object/$reference`,
   sounds, render with `--gl=swangle`, `master_audio`, `speech_coverage`, `write_srt`). Title =
   `titles[<title_style lever>]`. `metadata.json` format `toon`. No custom thumbnail.
4. **Register:** `pipeline.builder_for("toon")`, `repairer_for` (a `toon_repair.md` like `film_repair.md`),
   `qa_toon_vision.md` (cream faces, red only on the red object, captions clear of faces, Shorts UI zones).
5. **Config:** `formats.toon: {size: [1080, 1920], words: [200, 250]}`, `publish.slots_by_format.toon`,
   `learning.formats.toon.levers`: `title_style` [the_x_who, why, how, this], `hook_style`
   [paradox, if_you_ever, imagine_you], `story_mode` [third, second], `length` [~50 s, ~60 s, ~70 s].
6. **Ideas:** `research_toon.md`: hidden mechanisms and clever tricks (history, engineering, everyday
   objects, psychology, scams, Errata's tech stories). Topics must have a real mechanism and an
   actable plot.

## 4. Risks

- **CPU rendering of three.js** (`swangle`) is slow. The bible caps scene cost and the director must
  time 60 frames. Fallback if it can't hit ~25 min per Short: fake 2.5D with layered painted SVG sets
  in the existing 2D engine.
- **Headless three.js direction is harder than 2D SVG.** Quality depends on the kit and reference Short.
- **Saturation / "inauthentic content" policy:** the format is being cloned with public kits and
  templates since Nov 2026. A new cast and an original story every time are required, not optional.
- **Truth:** the mechanism must be real; invented plots never get pinned on real named people or dates.

## Sources
- Revid format study: https://www.revid.ai/true-story-cartoon-shorts
- YouMind / Caesar 2.5D stickman pipeline: https://youmind.com/landing/x-viral-articles/viral-25d-stickman-claude-kit
- claude-animated-shorts (MIT, Remotion + @remotion/three): https://github.com/mromidev/claude-animated-shorts
- Zack D-style AI pipeline (beats.json, shot cadence): https://github.com/Anil-matcha/zack-d-films-ai-video-generator
- Free-tools tutorial summary: https://videohighlight.com/v/M_1IGXSQX_g
- Remotion three.js rendering (`--gl=angle` / `swangle`): https://www.remotion.dev/docs/three
