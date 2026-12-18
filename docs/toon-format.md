# Toon format: cartoon story Shorts (research + wiring plan)

Started 2026-12-07. Status: **kit built, the 55 s reference Short "phreak" (v2) rendered (2026-12-08), and the format wired
into the nightly (2026-12-09, section 9): voice and final render on Kaggle's free T4.**

| File | Role |
|---|---|
| `src/yt_auto/prompts/toon_writer.md` | Script writer (claude -p, JSON out), same `$placeholders` as `film_writer.md` |
| `film/TOON.md` | Toon Bible: cast, world, motion layers, camera, structure, captions, sound, QA gate |
| `src/yt_auto/prompts/toon_director.md` | Headless Claude Code director that builds `src/toons/<slug>/` |
| `film/scripts/qa_motion.py` | Motion gate (optical flow): PASS/FAIL against the measured targets |
| `film/src/toon/` | The kit: `engine.ts` (three.js world + cards + ink/grade/DOF passes), `cast.ts` (our characters), `motion.ts` (camera keys, creep, roll, kicks, walk, blink), `paint.ts` (painted textures, signs), `lights.ts`, `ToonCanvas.tsx` (Remotion host), `ToonCaptions.tsx` |
| `film/src/toons/phreak/` | The reference Short (test): "the cereal-box whistle", world + story + composition `ToonPhreak` |
| `film/scripts/toon_sounds.py` | Code-made music bed + SFX per Short, cued from the word timings (`python3 scripts/toon_sounds.py phreak`) |
| `film/scripts/toon_voice.py` | Storyteller narration: Chatterbox on CPU from `film/narration/<slug>.json`, takes checked by Whisper, silence-only trims, word timings + caption merges (`uv run python film/scripts/toon_voice.py phreak`) |
| `film/tools/voice/refs/storyteller.wav` | The original storyteller reference (Kokoro `am_eric`, +2 semitones; `toon_voice.py --make-ref`) |
| `film/scripts/toon_faces.mjs` | Face QA on every frame without rendering: captions over faces, accidental edge crops, faces over 60% wide (`node scripts/toon_faces.mjs phreak`) |
| `film/scripts/toon_stills.mjs` | Review stills in one CPU browser session, tiled into a labelled contact sheet |
| `film/scripts/toon_master.py` | Face glow + two-pass loudnorm (-14 LUFS, -2 dBTP) with a CPU encoder |
| `tools/kaggle/toon_bench.sh` | Kaggle render/voice benchmark (CPU job, T4 job with the NVIDIA GL library fix, full-Short T4 job); its `toon_bench.py` holds the T4 recipe |
| `src/yt_auto/toon.py` | The builder (`build_toon`, `pipeline.builder_for("toon")`), its QA gates (`qa_checks`) and repair (`repair_toon`) |
| `src/yt_auto/toon_kaggle.py` | Private Kaggle datasets + T4 kernels for the voice and the render, with the CPU fallbacks' triggers |
| `tools/kaggle/toon_job.py` | The kernel script: `voice` (Chatterbox on CUDA through `toon_voice.py`) or `render` (NVIDIA GL fix, `--gl=angle-egl`) |
| `src/yt_auto/prompts/toon_repair.md`, `qa_toon_vision.md` | Director repair pass for QA failures; the visual QA reviewer for toon frames |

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

## 3. Rendering on Kaggle's free GPU (~30 h/week): measured 2026-12-09
Benchmark: `tools/kaggle/toon_bench.sh push cpu|gpu|gpufull` renders the real reference Short ("phreak", 1658 frames,
1080x1920, ink + DOF passes) from a prebuilt bundle on Kaggle and times it.

| Where | `--gl` | What drew the frames | Real chunks (s/frame) | Whole Short |
|---|---|---|---|---|
| Kaggle T4 (after the fix below) | `angle-egl` | Tesla T4 (NVIDIA EGL) | 0.21-0.43 | **6.5 min** (job: 7.6 min of GPU quota) |
| Kaggle CPU, 4 cores | `angle-egl` | Mesa llvmpipe (CPU) | 0.97-1.85 | 35.8 min |
| Kaggle CPU, 4 cores | `swangle` | SwiftShader (CPU) | 3.2-6.8 | ~2-3 h (not run) |
| Laptop CPU, 12 threads | `swangle` | SwiftShader (CPU) | ~1.5 (wall, `--concurrency=8`) | 41.5 min |

- **Kaggle's container only mounts CUDA** (`NVIDIA_DRIVER_CAPABILITIES=compute,utility`), so out of the box Chrome can't
  draw on the T4: `angle-egl` silently falls back to Mesa llvmpipe, and `angle` / `vulkan` / `egl` fail to start.
- **The fix (in `tools/kaggle/toon_bench.py`)**: download NVIDIA's `.run` for the running driver version
  (`nvidia-smi`: 580.178.04; https://us.download.nvidia.com/tesla/<ver>/), extract it (`-x`, no kernel module), copy the
  user-space EGL/GLES/GLX/Vulkan libraries into `/usr/lib/x86_64-linux-gnu`, register them with glvnd
  (`/usr/share/glvnd/egl_vendor.d/10_nvidia.json`) and Vulkan (`/etc/vulkan/icd.d/nvidia_icd.json`), `ldconfig`. Then
  `--gl=angle-egl` reports `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. About 20 s per job (397 MB
  download). The kit logs `GL_RENDERER=...` once per tab (`--log=verbose`), so a render can prove what drew it.
- **Same picture:** the T4 render matches the laptop's CPU render (PSNR 40-49 dB on the picture area) and passes the
  motion gate on its own (36.4% moving area, 2 hard cuts).
- **Voice on the T4:** Chatterbox 0.1.7 (Python 3.11 env via `uv`, plus `setuptools==80.10.2` for the watermark
  module) loads in 37 s and makes a take in ~4.3 s (vs ~70 s on the laptop CPU); Whisper hears every word.
- **Fallbacks without the T4:** `--gl=angle-egl` on any GPU-less 4-core box (Kaggle CPU kernel, the GitHub runner) uses
  llvmpipe, about 3.5x faster than `swangle`. Never use `angle-egl` on the laptop: there it takes the MX550.

Plan: the nightly job on GitHub Actions does script → director (stills on CPU) → `remotion bundle`, then pushes the
bundle + narration script as a private Kaggle dataset and runs a private T4 kernel that voices (Chatterbox, CUDA) and
renders (`--gl=angle-egl` after the library fix), then downloads the mp4 (the dataset/kernel/output pattern of
`tools/rvc/kaggle_run.sh`). Voice must come back before the director times the shots, so in practice two kernel runs
(voice, then render) or the director runs inside the kernel. If Kaggle fails or the quota is used up, render on the
runner with `--gl=angle-egl` (llvmpipe, ~36 min per Short).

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

## 6. The reference Short "phreak" (v2, 2026-12-08)
`ToonPhreak`, 1658 frames (55.3 s). Person + trick + twist: John Draper ("Captain Crunch", played by our own cast
character with a name label) blows a cereal-box toy whistle into a pay phone; "You see," the network signalled
"this line is free" with a 2600 Hz tone and the whistle hit it exactly; the twist: a magazine story gets him
arrested for toll fraud (1972), and two students named Steve read it too, build and sell blue boxes, and later
start Apple. Facts checked: the whistle's 2600 Hz, the 1971 magazine story and 1972 toll-fraud arrest, the
$150 blue boxes, and a 1960s Bell System ad offering three minutes "almost anywhere in the world" for $12
(the script says "could cost").
- Sets: the golden-hour street (booth, grocery, bank, diner, poles, wires, birds, the floating globe), the phone
  exchange vault under the booth (switch racks with blinking lamps, singing horns, the 2600 Hz sign, a
  frequency meter, the TRUNK LINE gate, a tunnel) reached by a dive down a cable duct in the sidewalk, a police
  car that drives in for the twist, and a college dorm room (window onto a campus) for the ending. 11 characters.
- Review fixes (v1 → v2): a named person and a twist; "You see," now explains the 2600 Hz mechanism and the $12
  price moved to the setup; frame 0 shows the stakes ("$12 → $0" tag + the booth's $12.00 rate plate); the globe
  and price tag read at ~3.5 s; ONE red ring (on the whistle, at "That toy whistle hit 2600"), all yellow rings
  replaced by 3D music notes; every frame checked by `toon_faces.mjs` (no caption over a face, no accidental
  edge crop); the ending holds 0.85 s on the punchline; music bed at `volume={0.28}`.
- Voice: `film/narration/phreak.json` → `toon_voice.py` (Chatterbox, CPU, 2-4 takes per line, Whisper-checked):
  186 words, 54.4 s of speech, 3.42 words/s, no pause over 0.3 s. Line 9 was reworded ("dial long" came out
  as "die a long" in every take).
- Render: `--gl=swangle` on the CPU only (the laptop GPU is off limits): 1658 frames in 41.5 min at
  `--concurrency=8` (~1.5 s/frame wall on the 12-thread laptop CPU). A framing fix to one shot was re-rendered
  alone (`--frames=340-425`, 3.3 min) and spliced in. Master: `film/scripts/toon_master.py` (RGB face glow,
  two-pass loudnorm, libopenh264 here because Fedora's ffmpeg has no libx264).
- Motion gate (`qa_motion.py` on the final mp4): PASS. 99.9% of frames moving, 99.5% local motion, 0.06% dead
  frames, 36.8% moving area, a composition change every 2.13 s, 2 hard cuts (globe → street on "Back", street →
  dorm on "But"; the duct dive and rise are soft). Before the shots' drifts orbited their subjects the moving
  area was 26.6% (FAIL): slow push-ins add almost nothing once the camera motion is fitted out, orbits add parallax.
- Final mix: -14.0 LUFS integrated, true peak -3.4 dBTP, loudness range 1.6 LU; music ~20.7 dB under the voice
  (bed at `volume={0.28}`); Whisper hears 99.4% of the script words in the finished mix.
- Thumbnails (`thumbs.make`, CPU stills): A "TOY WHISTLE" (red ring on the whistle), B "HE KNEW", C "$12 → $0"
  re-made on the globe frame (on the booth frame the headline sat on top of the in-world "$12 → $0" tag).
- v1 (21.6 s, 2026-12-08) was rendered with `--gl=angle-egl` on the laptop's MX550 (0.18 s/frame; `--gl=angle`
  fails to get a WebGL context there, `vulkan` works). The user has since ruled the laptop GPU out: render on
  the CPU (`swangle`) or on Kaggle. The Kaggle benchmark (section 3) renders this Short in 6.5 min on a T4.

Known gaps: characters still walk front-on (no side view); one Short is not yet a style range (one street,
one vault, one room).

## 7. Thumbnails
Topic thumbnails (`src/yt_auto/thumbs.py`, `docs/thumbnails.md`) work for both formats: `fmt="toon"` makes
1080x1920 Shorts thumbnails (render frames with props `{"thumb": true}` so captions are hidden, and the toon
`--gl` mode). Uploads already set a custom thumbnail for every format except `short`.

## 8. Switch day: niche and branding (decided 2026-12-09)
**Decision (user, 2026-12-09): the stories widen from tech to any system with a flaw.** Machines, networks,
games, laws, markets and money all count. Each story is a person who finds the flaw and uses it (the trick),
and what happens next (the twist). Tech hacks and cons stay as one lane among several. The channel's old
closing line, "Every system has a flaw. Go looking for it.", is now the whole premise.

Keep: the name Errata (a list of mistakes found after the fact), @ErrataStories, the red `#FF2A2A` ring, that
closing line, the topic thumbnails.

Items 2 and 4 went live early, on 2026-12-09, at the user's request; items 1 and 3 landed with the toon wiring
on 2026-12-10 (section 9). Cross-posting is YouTube + TikTok + Instagram only (Snapchat dropped 2026-12-09).
1. **DONE 2026-12-10: `config.yaml`**
   - `channel.niche` (the toon writer reads it as `$niche`):
     > True stories, told as 45-65 second cartoon Shorts, of people who found the flaw in a system and used it:
     > hackers and phone phreaks, con artists and lottery beaters, card counters, loophole hunters, inventors
     > who broke the rules, and the twist that followed. Any system counts: machines, networks, games, laws,
     > markets and money. Audience: curious teens and adults who love a clever trick and a true story.
   - `channel.voice_tone`: "lively, fast storyteller, like telling a friend the craziest true story you know".
   - `default_format: toon`, `compilation.enabled: false` (no new films feed it).
   - `crosspost.hashtags`: `["#truestory", "#errata"]` instead of `#techhistory`.
   - Also (user, 2026-12-10): toons are fully automatic. `publish.auto_approve: true` (already on), the toon slot
     `publish.slots_by_format.toon: ["17:00"]` (built overnight, public at 5 pm Toronto), and
     `crosspost.delay_hours: 0` so TikTok and Instagram go out on the first publish run after YouTube.
2. **DONE 2026-12-09: `tools/branding.py`, then `tools/branding.py --apply`.** Banner, description and keywords
   are live and were read back through the API. The three example stories in the description were checked first:
   Draper's Cap'n Crunch whistle and the 2600 Hz trunk tone, James Harvey's MIT group and the Cash WinFall roll-downs
   (2005-2011, no laws broken), and Michael Larson memorising the Press Your Luck board's five patterns (1984,
   $110,237). Only the profile picture is left (no API): upload `assets/branding/avatar.png` in YouTube Studio
   (Customization → Branding) and on TikTok and Instagram.
   - Tagline: **"Real people. Real tricks. One twist."** ("explained" goes: explainers are what the format avoids.)
   - `DESCRIPTION`:
     > Real people. Real tricks. One twist.
     >
     > Errata: a list of mistakes, found after the fact. Every system has one: a machine, a network, a game, a
     > law, a market. These are the true stories of the people who found the flaw and used it, and what
     > happened next. A toy whistle that opened the phone network. Students who beat a state lottery with
     > arithmetic. A game-show contestant who memorised the "random" board.
     >
     > Cartoon stories under a minute, with sources in every description.
     >
     > Every system has a flaw. Go looking for it.
   - `KEYWORDS`: `"Errata" "true stories" "animated stories" "cartoon stories" loopholes hacks scams "con artists"
     heists "how they did it" "tech history"`.
   - Avatar and banner redrawn in the toon style (`film/src/toons/brand/`: `set.ts` is a golden-hour street
     built with the toon kit whose shop signs nod to the story lanes (lottery, game show, bank, arcade, casino,
     telephone); `Brand.tsx` has `ToonAvatar` and `ToonBanner`, registered as the `Avatar` and `Banner`
     compositions). The avatar is our host character (teal shirt, yellow backwards cap, sly face, both brows
     clear of the brim) inside the red ring, against the blurred sunset street. It was checked at 98, 48 and
     32 px. The banner has five of our cast and ERRATA in Lilita One inside the red ring, with the tagline
     under it. The ring, title, tagline, the host and the shocked teen sit inside the 1546x423 phone-safe
     centre. CPU render (`--gl=swangle`), ~15 s each. The toon engine now takes any frame size
     (`ToonEngine(canvas, {w, h, ink, cardScale})`), and `Outfit.hatLift` raises a hat so that raised brows
     clear the brim.
3. **DONE 2026-12-10: Ideas** (`src/yt_auto/prompts/research_toon.md`, used when `default_format: toon`): the
   wider lanes above. Reject tragedies where people died (a joke every 10 s can't carry them), outages, and slow
   problems with no hero (Y2K). Film topics that already have a person + trick + twist (the Morris worm, Enigma's
   operators' habits) may be retold as toons. The 41 film Idea rows were switched to Format `toon`
   (2026-12-10); the writer treats a row's Topic as a seed, and the story check closes the ones that can't be a
   toon (Therac-25, 737 MAX, the cloud outages) as Rejected with a one-line reason.
4. **DONE 2026-12-09: YouTube.** All nine films are in the public playlist "Errata Documentaries"
   (`PLJZwVypn76Qg`, oldest first). They also keep their themed playlists. The four film-cut Shorts are not in it.
   Optional, Studio only: Customization → Layout, add the playlist as a home-page section below the Shorts.
5. Optional: an in-world "ERRATA" sign or poster in every set, for recognition without breaking the
   "no intro, no logo" rule.

## 9. The nightly wiring (built 2026-12-09)
The nightly builds toons (`default_format: toon` since 2026-12-10; `pipeline.builder_for("toon")`); locally
`uv run yt-auto make --format toon [--topic "..."]` (resume with `--from out/<date>-<slug>-toon`).

| Stage (`src/yt_auto/toon.py`) | Where | Cached in |
|---|---|---|
| script: `toon_writer` (opus, JSON schema incl. cast/sets/signs/numbers), similarity guard, script check (x2), sources checked | here | `job/script.json` |
| voice: `film/narration/<slug>.json` → `toon_voice.py` (3 takes a line, up to 2 more rounds for lines Whisper didn't fully hear) | **Kaggle T4**, else this CPU | `film/public/voice/<slug>.*` |
| scenes: headless Claude Code with `toon_director` (story.ts/world.ts/Short.tsx, Root.tsx, `toon_sounds.py <slug>`, stills + proxy motion gate on `--gl=swangle`) | here | `src/toons/<slug>/film.json` |
| face check `toon_faces.mjs` (one director repair pass if it flags frames), music + SFX | here | |
| `remotion bundle` (public/ trimmed to this Short's audio) → render | **Kaggle T4** `--gl=angle-egl`, else `swangle` here / llvmpipe on the runner | |
| `toon_master.py` (face glow, -14 LUFS, -2 dBTP), Whisper speech check, `captions.srt`, `metadata.json` (format `toon`, where the voice and render ran) | here | `job/` |
| topic thumbnails (`thumbs.make(..., fmt="toon", frame_props={"thumb": True})`, stills on `swangle`) | here | `job/thumbnail*.jpg` |
| QA (`agents.qa_review` → `toon.qa_checks`): motion gate PASS on the final mp4, `toon_faces.mjs` OK, -14 ± 1 LUFS and true peak ≤ -1, Whisper ≥ 90%, no blank stretch, title/sources; `qa_toon_vision` on 12 frames; script check. Motion/face/visual fails go back to the director once (`toon_repair`) and re-render | here | `job/qa.json` |

**Kaggle (`src/yt_auto/toon_kaggle.py`, kernel `tools/kaggle/toon_job.py`).** Two private datasets
(`<user>/yt-auto-toon-voice-in`, `-render-in`) and two private T4 kernels (`yt-auto-toon-voice`, `-render`). Each push
carries a fresh nonce in both the dataset's `job.json` and the kernel script, so a stale dataset version or the
previous run's output is never mistaken for this run's. The render job installs NVIDIA's GL libraries, probes two
frames and stops at once if `GL_RENDERER` is not the T4 (no llvmpipe render on GPU quota); the host then checks the
downloaded logs again: every `GL_RENDERER=` must be the Tesla T4. Any failure (no CLI/token, quota, kernel error,
timeout) falls back to this machine: the CPU voice, and `--gl=swangle` (laptop) or `--gl=angle-egl` = Mesa llvmpipe
(the GPU-less CI runner, `toon.fallback_gl`). GPU modes never run on the laptop; `toon_voice.py` refuses
`TOON_VOICE_DEVICE=cuda` outside a Kaggle job.
Smoke tests (2026-12-09): the voice job (3 lines, 2 takes each) took 4.7 min door to door, ~4 s a take on CUDA,
every word heard; the render job drew 60 frames of `ToonPhreak` on the T4 in 22.7 s (2.8 min door to door).
**Kaggle's queue.** A T4 is not always free: on 2026-12-10 a voice kernel sat in `QUEUED` for over an hour
(nothing else of ours was running). The host logs the wait every 5 min, falls back after `voice_timeout_min` /
`render_timeout_min`, and leaves `job/kaggle-<job>.pending.json` (the inputs' fingerprint + nonce): a resumed
build on the same machine (`--from`) with the same inputs waits for that run instead of pushing and queuing
again (on CI the job dir does not survive the night, so there the fallback is what counts).

**CI.** Repo secrets `KAGGLE_USERNAME` + `KAGGLE_KEY` (the old-style kaggle.json login, user kernelkids; the CLI
reads both from the environment) turn the T4 on. They are handed only to the `nightly` step (the job just sees
`HAS_KAGGLE`); the run installs the CLI (`uv tool install kaggle`) and mesa's EGL for the llvmpipe fallback. Generated code (the Short, `src/toon/`,
`toon_sounds.py`, narration + timings) is committed back and the render goes to the release `toon-<slug>`
(`cuts.persist`).

**Levers** (`learning.formats.toon.levers`): `title_style` picks the writer's title of that style, `length` sets the
word budget (`toon.LENGTHS`: 135-150 / 165-180 / 190-205), `hook_style` goes to the writer as guidance.

**Length.** The storyteller reads ~3.2-3.4 words/s (the first dry-run script, 232 words, voiced to 72 s), so the
default budget is `formats.toon.words: [165, 195]`. The voice decides: narration outside 38-64 s gets one rewrite
of the same story to the word count that measured voice needs, then a re-voice (`toon.fit_length`); still outside,
the build fails rather than ship a 70 s "Short".

**Story rules: a hard gate** (pass and warn both auto-publish). `toon_story_check.md` checks every script before it
is voiced: a person, a trick and a twist; not an explainer; no tragedy where people died; no outage without a
clever hero; a true "You see," mechanism; no invented events pinned on real people; no made-up numbers.
`reject` (the idea itself can't be a toon) raises `toon.StoryRejected`, and `pipeline.produce` closes the row as
**Rejected** with the reason (never retried, never published). `fix` rewrites (up to twice), and a script still
breaking a rule fails the build. QA runs the same check again on the finished Short; any break is a `[fail]`.

**Search-first metadata** (the user's SEO brief, applied to YouTube, TikTok and Instagram). The writer returns
5-8 `search_phrases` labelled with the searcher's intent (informational, how-to, comparison, problem-solving), three
`captions` (curiosity / direct / relatable, under ~150 characters, each ending on a natural comment or save prompt)
plus `best_caption`, 1-2 `hook_text` lines (at most ~5 words) and 4-6 topic `hashtags` (broad + sub-niche; generic
tags like #fyp, #foryou, #viral are stripped in code). Evidence only: no invented volumes or view counts, one topic
per video, the words people really type. The description's first sentence leads with the main phrase, the YouTube
tags come from the phrases, the director shows the first hook line in the world by 2 s (never a title card), and
`metadata.json` carries everything; `social.stash` copies `social: {caption, hashtags}` into the Crosspost column and
`social.caption` posts the best caption plus the hashtags (Instagram: 5 in total). Toons drop the film-era "Full
story on YouTube" line: the toon is the whole story and both bios point to YouTube.

### The first dry run: "rolldown" (2026-12-09/10)
`yt-auto make --format toon --topic "<the MIT students and Massachusetts' Cash WinFall roll-downs>"` →
`ToonRolldown`, "The Lottery Rule Nobody Read Except One Student", 61.1 s (`film/src/toons/rolldown/`).
- Script: the story gate's first verdict was `fix` (lines 5-7 invented a mocking scene pinned on the real James
  Harvey); the rewrite kept him to documented beats. 18 lines, 191 words.
- Length: the first draft (232 words, before the budget change) voiced to 72 s; the new 165-195 budget gave 60.6 s.
- Voice: the first attempt ran on Kaggle's T4 (20 lines in 14.8 min). The redo sat in Kaggle's GPU queue for hours
  (the render kernel queued too: the account's T4 was unavailable all day), so it came from `toon_voice.py` on the
  laptop CPU (~64 s a take, every line heard; Whisper spells "WinFall" as "windfall").
- Director (opus, headless): 64 compositions, ~40 min, with opt-in additions to `src/toon/cast.ts` (wink/bored
  faces, comb-over, chef hat, hood, backpack, tie, cheeks, slim/round bodies, left-hand props, brochure/cup/calculator/
  envelope/ticket/fan/cheque props); defaults draw every older Short exactly as before. Two director runs died on the
  5-hour usage limit first; `clear_partial` now resets a half-built Short before a rerun.
- Render: Kaggle queued past `render_timeout_min` (90) → the fallback rendered on the laptop CPU with
  `--gl=swangle --concurrency=8` in ~30 min. That fallback also caught a bug: deleting the bundle's source maps
  breaks `remotion render <bundle>` (fixed, test added).
- QA v1: warn. Motion gate PASS (47.6% moving area, a new composition every 0.94 s, 1 hard cut), faces OK,
  -14.0 LUFS / -2.8 dBTP, Whisper 97%, captions 100%, story rules pass. Two warnings were real: a duplicated
  search-phrase lead in the description (fixed: `toon.lead` only adds the phrase when the summary doesn't already say
  it) and the gumball machine's red cap across a face at 33 s (scaled the machine to 0.7). Because warn auto-publishes,
  a prop across a face is now a visual-QA fail.
- QA v2 (stricter vision rule): **fail** on two more face occlusions (a window mullion across the clerk's face at
  2.5 s, flying tickets over his face at 58.6 s). The build's own repair pass sent them to the director (`toon_repair`),
  re-rendered and re-checked: **warn, no fails**. Final: 61.1 s, motion gate PASS (47.3% moving area, a composition
  change every 0.94 s, 1 hard cut), faces OK on all 1833 frames, -14.0 LUFS / -2.8 dBTP, Whisper 97%, captions 100%,
  story rules and script check pass. Left as warnings: cheques and a price sign over lower faces (eyes and brows clear),
  one face half out at the left edge at 22.9 s. Thumbnails: "THE $2M SACK" (the ring), "THEY KNEW", "MOUNTAIN of
  tickets". Not published (no Notion row); the mp4 and thumbnails are in the main checkout's `out/toon-test/`.

## 10. Running it hands-off (decided 2026-12-10)
The user's answers on how the pipeline should run, and what changed for them:
- **Length:** every toon is ~90 s, fixed for now (`formats.toon.words` [285, 305], `toon.SPEECH_S` 82-95 s; the
  `length` lever is gone). The extra half-minute goes on story beats, never slower shots.
- **Volume:** one toon a day (`publish.build_days` = every day), public at 5 pm Toronto, auto-approved on a QA pass;
  TikTok and Instagram follow within ~30 min (`crosspost.delay_hours: 0`).
- **When it runs:** preflight 10:15 UTC, nightly 10:30 UTC (05:15 / 05:30 Toronto). The owner uses Claude mostly
  5 pm-1 am Toronto (measured from session history, Nov-Dec 2026), so the build's Claude use starts after their
  5-hour window has closed and is done long before the 5 pm slot.
- **Kaggle:** a kernel still QUEUED after `toon.kaggle.queue_timeout_min` (20) falls back to the CPU at once (on
  2026-12-10 the account got no T4 all day). The CPU voice does one take per line (`toon.cpu_takes`), retaking only
  lines Whisper doesn't hear right, so voice + director + llvmpipe render fit the CI job. Free GPU backups were
  checked: Modal's useful free tier needs a card on file and Colab can't be automated, so the free backup is the
  GitHub runner's CPU.
- **Alerts:** a broken login or key (YouTube, Notion, Claude, Zernio, Kaggle) pushes an ntfy alert at once
  (daily full preflight + a `--quick` check every 6 h). Everything else stays in the weekly report.
- **Weekly report:** one line per platform (YouTube, TikTok, Instagram).
- **Learning:** the reward mixes YouTube, TikTok and Instagram (`learning.platform_weights` 0.6 / 0.2 / 0.2).
  YouTube weighs most because its Partner Program is open in Canada (1,000 subscribers + 10M Shorts views in
  90 days until 2027-01-31; double from 2027-02-01 for new applicants), while TikTok's Creator Rewards may not be
  and Instagram has no standing Reels payouts there.
- **Topics:** politics only as non-partisan, educational history of how a rule or loophole worked; no religion; no
  money tricks told as advice; no private living people (research_toon.md, toon_story_check.md rule 7).
- **Unchanged:** no recurring mascot (a new cast every toon), Shorts only, English for North America, the same video
  and time on every platform, comments left alone, $0 budget.

## Sources
- ricksclips-style kit (MIT): https://stickstyle.pages.dev/
- Revid format study: https://www.revid.ai/true-story-cartoon-shorts
- YouMind / Caesar pipeline article: https://youmind.com/landing/x-viral-articles/viral-25d-stickman-claude-kit
- claude-animated-shorts (MIT, Remotion + @remotion/three): https://github.com/mromidev/claude-animated-shorts
- Zack D-style AI pipeline: https://github.com/Anil-matcha/zack-d-films-ai-video-generator
- Remotion three.js rendering and `--gl` modes: https://www.remotion.dev/docs/three

## Unstick (2026-12-16): why no toon had shipped, and what changed
No toon reached YouTube in the first week of the toon-only channel. Causes and fixes:
- **Director never finished.** Every night it hit its 150-min timeout, was retried from scratch (`clear_partial`), timed
  out again, and the run still ended green. Now: `toon.director_model` / `writer_model` = **sonnet** (about half
  opus's usage per token); stills and proxies use `--gl=$gl` = llvmpipe on the runner (was swangle, ~3.5x slower);
  at most `proxy_renders` proxies; the timeout is cut to fit the CI job (`heal.job_min` - `director_reserve_min`);
  a timed-out session is **resumed** once (`--resume`, `director_resume_min`) to finish instead of starting over;
  `toon.DirectorTimeout` is never retried inside the night. Each session streams to
  `out/artifacts/director/<slug>.jsonl` (uploaded with the run) with a progress line every 10 min.
- **QA length bound** for toons was 35-70 s; now 80-100 s (`agents.py`).
- **Healed toons were QA'd as duo Shorts**: `job.json` was not restored on fresh runners (KeyError 'speaker',
  15-60 s bound). `_build_toon` rewrites it and `cuts.persist` uploads it.
- **Silent green runs**: `nightly_status` is red when nothing reached Needs Approval/Scheduled/Live (the doctor
  diagnoses; it only changes code for a real bug).
- **Nightly cancelled by publish**: one concurrency group keeps one pending run, so the 05:30Z publish replaced the
  nightly. Publish now has its own group and the nightly leaves publishing to it on CI (`YT_AUTO_NIGHTLY_PUBLISH=0`).
- **Loops**: `heal.max_nights: 4` closes a Failed row as Rejected (was never); a transient failure with a script
  resumes via the heal pass, and `heal.max_requeues: 2` caps back-to-Idea requeues; `heal.per_night: 1`,
  `budget_min: 180`.
- **Kaggle queue**: `queue_timeout_min: 10`, and after one "no T4 free" the rest of the run uses the CPU at once.
- **Budget meter**: every director session is metered (killed ones too, from the stream) and flushed right away.
  `llm.budget.weekly_tokens` may need retuning once real numbers come in.

## 11. Rick's Clips pack v2 (2026-12-17): length experiment + advisory gates

Downloads: a 31-short measured study (299.9M views), an 8-step system doc (camera rules from 813 framings,
animation-as-numbers) and a Blender skill kit. The Blender kit is **not** adopted (Windows/interactive,
~5 h Cycles renders vs our headless Remotion on Kaggle's T4 in ~6.5 min); its numbers are. The study
largely confirms section 1 (idea/title decide; production is the floor) on a bigger sample. What changed:

- **Length is an experiment again.** `learn` picks `s60` (185-215 words, speech 52-68 s) or `s90`
  (config budget, speech 82-95 s) per toon (`toon.LENGTHS`/`word_range`/`speech_range`; `fit_length`
  enforces the arm's range). The study's 55-66 s winning bin is confounded (it arrived with better
  visuals; n=3 over 66 s), so the channel's own rewards arbitrate rather than a one-off comparison.
  The QA duration bound widened to 48-100 s to admit both arms.
- **Concept gate** (writer + story check rule 8 + research prompt): one person, one strange physical act
  with a specific object, mechanism in <=2 sentences, one payoff image, documented true core. Missing
  pieces are a *fix* (rewrite), not a reject, so a misfiring gate cannot silently empty a night.
- **Advisory QA** (`toon.qa_checks`, warn-only, recorded in facts): measured loudness range (the
  `loudnorm LRA=11` parameter is a target ceiling, not the output — phreak measured 1.6 LU),
  brightness/saturation HSV means vs the reference ranges, speech start/end-gap from word timings,
  and title style flags. Duration/pace stay governed by the length arm, not Rick's.
- **Camera/motion**: TOON.md now says land-and-hold (<=0.3 fw/s normal moves, >=12 f eases) alongside
  the creep/roll language; `qa_motion.py` reports camera hard-stop landings as advisory; walk gait is
  distance-driven (`motion.ts walk`, all three `walkIn` copies) so feet stay planted through eases.
- **Sets**: the writer asks for 4-6 distinct locations across >=2 lighting states (hits run 5-13 places).
- **Frame 0** is in the vision QA checklist (character mid-act, trick object readable).

Deliberately not adopted: real-recorded SFX and scene-lit cards (conflict with the code-made-audio rule
and the pure-white-face measurement), and the skill's dissolve ban (dissolves are 27% of the reference
channel's framing starts; our moving dissolves stay).
