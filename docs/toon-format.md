# Toon format: cartoon story Shorts (research + wiring plan)

Started 2026-12-07. Status: **kit built and a 21.6 s test Short rendered (2026-12-08); not wired into the nightly yet.**

| File | Role |
|---|---|
| `src/yt_auto/prompts/toon_writer.md` | Script writer (claude -p, JSON out), same `$placeholders` as `film_writer.md` |
| `film/TOON.md` | Toon Bible: cast, world, motion layers, camera, structure, captions, sound, QA gate |
| `src/yt_auto/prompts/toon_director.md` | Headless Claude Code director that builds `src/toons/<slug>/` |
| `film/scripts/qa_motion.py` | Motion gate (optical flow): PASS/FAIL against the measured targets |
| `film/src/toon/` | The kit: `engine.ts` (three.js world + cards + ink/grade/DOF passes), `cast.ts` (our characters), `motion.ts` (camera keys, creep, roll, kicks, walk, blink), `paint.ts` (painted textures, signs), `lights.ts`, `ToonCanvas.tsx` (Remotion host), `ToonCaptions.tsx` |
| `film/src/toons/phreak/` | The reference Short (test): "the cereal-box whistle", world + story + composition `ToonPhreak` |
| `film/scripts/toon_sounds.py` | Code-made music bed + SFX per Short (`python3 scripts/toon_sounds.py phreak`) |

## 1. The reference channel (@RicksClips3000, studied 2026-12-07)

- ~234k subscribers. Comic dubs until ~Sep 2026, then original narrated "story with a trick and a twist"
  cartoons from Oct 2026 (single Shorts at 15M, 11M, 6.9M views).
- Sources of the numbers below: our own frame and audio checks of two Shorts, seven auto-transcripts,
  and the **ricksclips-style kit** by @caesarscales (MIT; https://stickstyle.pages.dev, the "follow"
  gate is only cosmetic: the zip is a direct link). The kit holds a measured frame-by-frame study of
  19 of the channel's videos (~33,000 frames), a rulebook, script and hook guides, a three.js engine
  with ink/DOF/grade passes, a Blender set builder and the motion QA gate we ported.
- Validation: our port of the gate on "The Burglar Who Only Moved Furniture" gives 97.4% moving,
  2.6% dead, 33.5% moving area, a composition change every 2.16 s, 0 hard cuts (the kit reports
  97.7 / 2.3 / 33.2 / 2.34 / 0).

### What decides views
The kit correlated 25 production measurements with views across 19 videos: none matter (|r| < 0.33).
The craft is constant; **the idea and title decide 120K vs 32M.** Explainer titles flop
("The Science Behind Slot Machines" 123K, "How Painkillers Actually Work" 309K); stories with a person,
a trick and a twist hit ("The Ancient Jar That Warned an Empire" 32M, "Why Perfect Railroads Don't
Work" 27M). 6 of 19 are money/gambling/lottery/betting stories, the strongest lane.

### The measured craft bar (medians)
60.5 s; 3.67 words/s with at most ~0.45 s pauses; any motion on 96.6% of frames; 3.4% dead frames;
a third of the pixels moving; a new composition every 2.1 s; 0 hard cuts; camera moving on 83% of
frames with roll on 38%; faces pure white; 3.8 hue families per frame; brightness 0.64; head width
~7% of the frame; 3+ characters in 25% of frames; music ~20 dB under the voice; ~7.7 SFX per 10 s at
~-12 dB; -14 LUFS, true peak -2. Captions 1-2 words, white with a black outline, y ≈ 1250-1350.

## 2. What we keep vs change
Keep (craft conventions): 2D cards in inked 3D sets, the story skeleton and triple hook, the motion
layers and camera language, the measured numbers and the QA gate.
Our own: the cast ("Errata toons" on the channel's IK stick skeleton, white heads, brow-driven faces),
the red ring on the trick object (Errata's accent), every story and script, an original synthetic voice,
code-made sound. We don't use the kit's locked `rick.js` character renderer (it is built to replicate
that channel's characters as closely as possible).

## 3. Rendering on Kaggle's free GPU (~30 h/week)
Heavy three.js scenes render at ~3.5 s/frame on CPU (SwiftShader), so a 60 s Short is ~1.75 h on a free
GitHub runner, and ~1 s/frame on a mid-range desktop GPU (kit measurements).
Plan: the nightly job on GitHub Actions does script → voice → director (stills and proxy on CPU are
fine) → `remotion bundle`, then pushes the bundle + voice as a private Kaggle dataset and runs a private
GPU kernel that renders with `npx remotion render` and the GPU `--gl` mode, then downloads the mp4
(the same dataset/kernel/output pattern as `tools/rvc/kaggle_run.sh`). If Kaggle fails or the weekly
quota is used up, render on the runner with `--gl=swangle` (slow but works).
GPU probe results: see section 6.

## 4. Wiring plan
1. **One-time kit (interactive session, not headless):** `npm i three @remotion/three@4.0.545
   @react-three/fiber` in `film/`; build `src/toon/` (stage, light presets, inverted-hull ink, sky,
   haze, DOF, Canvas2D card painter with our faces and poses, camera rig with fast-move/drift/roll/
   shake and the transition toolkit, 3D FX, sign boards, `ToonCaptions` with Lilita One). The kit's
   three.js engine (`engine/web/toonbase.js`, ink/DOF/grade passes, MIT) is the reference to port.
   Hand-make ONE reference Short in `src/toons/<reference>/` that passes the motion gate; add the
   `{/* TOONS (yt-auto's toon builder ...` marker to `src/Root.tsx`.
2. **Voice:** a new original reference `tools/voice/refs/storyteller.wav` (bright, mid-high, very
   melodic: the reference sits at ~180-210 Hz with a ~12-semitone range), Chatterbox with higher
   exaggeration, no time-stretching (write shorter instead), silence-only trimming (below -58 dB,
   90 ms guards), ~3:1 compression. Word timings to `public/voice/<slug>.words.json` with
   `captions.line_word_timings`.
3. **`src/yt_auto/toon.py` → `build_toon`:** reuse film.py stages (write_script with `toon_writer`,
   precheck, voice, `stage_direct` with `toon_director` and `$cast/$sets/$signs/$trick_object/$reference`,
   sounds, Kaggle render with swangle fallback, `master_audio`, `speech_coverage`, `write_srt`).
   Title = `titles[<title_style lever>]` (fallback `best_title`). `metadata.json` format `toon`.
4. **QA:** run `qa_motion.py` on the final render as a Python check in `agents.qa` for format `toon`
   (add `opencv-python-headless`); a `qa_toon_vision.md` for the stills (white faces, brows visible,
   no hat-only/cropped/body-part frames, captions clear of faces, red ring placement).
   `repairer_for("toon")` with a `toon_repair.md` like `film_repair.md`.
5. **Register + config:** `pipeline.builder_for("toon")`; `formats.toon: {size: [1080, 1920],
   words: [180, 240]}`; `publish.slots_by_format.toon`; `learning.formats.toon.levers`:
   `title_style` [that_did, doesnt_work, nobody, why_group, breaks_rule], `hook_style`
   [action, paradox, you, rule], `length` [~45 s, ~55 s, ~65 s].
6. **Ideas:** `research_toon.md`: stories with a person, a trick and a twist; money/cons/gambling/heist/
   loophole lane first (tech cons and hacks fit it), then old tech, psychology, weird rules. Reject
   explainer premises at the idea stage.

## 5. Risks
- **Headless three.js direction is much harder than 2D SVG.** Quality depends on the kit and the
  reference Short; the motion gate catches flat videos before upload.
- **Saturation and "inauthentic content":** public kits and templates have been cloning this format
  since Nov 2026. A new cast and an original story every time are required.
- **Sound:** the kit insists on real downloaded SFX/music (it found synthesized audio weaker); the
  channel rule is code-made audio for Content ID safety. Revisit only with a licence-logged CC0 library.
- **Truth:** the mechanism must be real; invented plots never get pinned on real named people or dates.

## 6. The test Short (2026-12-08)
`ToonPhreak`, 648 frames: 1960s street at golden hour, phone booth, grocery, diner, poles and wires with birds,
the globe; 7 characters (3 friends, hero, grocer, 2 passers-by); ~17 compositions; Chatterbox voice from an
original Kokoro reference (am_eric +2 semitones, exaggeration 0.72); code-made bed and SFX.
- Motion gate: PASS (100% moving, 44% moving area, composition change every 1.54 s, 0 hard cuts detected).
- Final mix: -14.0 LUFS, peak -2.5 dB; whisper hears 100% of the script words over the music.
- Render: `--gl=angle-egl` on the laptop's MX550 = 0.18 s/frame (648 frames in ~2 min at full size).
  `--gl=angle` fails to create a WebGL context on this machine; `vulkan` also works; `swangle` (CPU) works
  but the kit measured ~3.5 s/frame for heavy scenes.
- Local recipe: `npx remotion render src/index.ts ToonPhreak out/phreak_raw.mp4 --gl=angle-egl`, then ffmpeg face
  glow (screen blend 0.4) + two-pass loudnorm to -14 LUFS / -2 dBTP (h264_nvenc, libopenh264 fallback).
- Kaggle GPU probe (`kernelkids/yt-auto-gpu-probe`, renders a 90-frame three.js scene with each `--gl` mode):
  pushed 2026-12-08, still queued for a GPU at the time of writing. Check with
  `kaggle kernels status kernelkids/yt-auto-gpu-probe`; results land in `results.json` of its output.

Known gaps in the test: narration 3.3 words/s (target 3.7: write a slightly longer script rather than speeding
up the voice); characters walk front-on (no side view yet); only one set style (golden street).

## 7. Thumbnails
Topic thumbnails (`src/yt_auto/thumbs.py`, `docs/thumbnails.md`) work for both formats: `fmt="toon"` makes
1080x1920 Shorts thumbnails (render frames with props `{"thumb": true}` so captions are hidden, and the toon
`--gl` mode). Uploads already set a custom thumbnail for every format except `short`.

## Sources
- ricksclips-style kit (MIT): https://stickstyle.pages.dev/
- Revid format study: https://www.revid.ai/true-story-cartoon-shorts
- YouMind / Caesar pipeline article: https://youmind.com/landing/x-viral-articles/viral-25d-stickman-claude-kit
- claude-animated-shorts (MIT, Remotion + @remotion/three): https://github.com/mromidev/claude-animated-shorts
- Zack D-style AI pipeline: https://github.com/Anil-matcha/zack-d-films-ai-video-generator
- Remotion three.js rendering and `--gl` modes: https://www.remotion.dev/docs/three
