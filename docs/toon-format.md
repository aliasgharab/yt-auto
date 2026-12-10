# Toon format: cartoon story Shorts (research + wiring plan)

Started 2026-12-07. Status: **kit built and the 55 s reference Short "phreak" (v2) rendered (2026-12-08); not wired into the nightly yet.**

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
  the CPU (`swangle`) or on Kaggle. Kaggle GPU probe: `kernelkids/yt-auto-gpu-probe` (`kaggle kernels status
  kernelkids/yt-auto-gpu-probe`; results in `results.json` of its output).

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

Do the rest on the day the first toon goes live. Items 2 and 4 went live early, on 2026-12-09, at the user's
request, so the channel already looks like the toon channel while the films are still its only uploads:
1. **`config.yaml`**
   - `channel.niche` (the toon writer reads it as `$niche`; today it still says "dark documentaries"):
     > True stories, told as 45-65 second cartoon Shorts, of people who found the flaw in a system and used it:
     > hackers and phone phreaks, con artists and lottery beaters, card counters, loophole hunters, inventors
     > who broke the rules, and the twist that followed. Any system counts: machines, networks, games, laws,
     > markets and money. Audience: curious teens and adults who love a clever trick and a true story.
   - `channel.voice_tone`: "lively, fast storyteller, like telling a friend the craziest true story you know".
   - `default_format: toon`, `compilation.enabled: false` (no new films feed it).
   - `crosspost.hashtags`: `["#truestory", "#errata"]` instead of `#techhistory`.
2. **DONE 2026-12-09: `tools/branding.py`, then `tools/branding.py --apply`.** Banner, description and keywords
   are live and were read back through the API. The three example stories in the description were checked first:
   Draper's Cap'n Crunch whistle and the 2600 Hz trunk tone, James Harvey's MIT group and the Cash WinFall roll-downs
   (2005-2011, no laws broken), and Michael Larson memorising the Press Your Luck board's five patterns (1984,
   $110,237). Only the profile picture is left (no API): upload `assets/branding/avatar.png` in YouTube Studio
   (Customization → Branding) and on TikTok/Instagram/Snapchat.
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
3. **Ideas** (`research_toon.md`, wiring step 6): the wider lanes above. Reject tragedies where people died
   (a joke every 10 s can't carry them), outages, and slow problems with no hero (Y2K). Film topics that already
   have a person + trick + twist (the Morris worm, Enigma's operators' habits) may be retold as toons.
4. **DONE 2026-12-09: YouTube.** All nine films are in the public playlist "Errata Documentaries"
   (`PLJZwVypn76Qg`, oldest first). They also keep their themed playlists. The four film-cut Shorts are not in it.
   Optional, Studio only: Customization → Layout, add the playlist as a home-page section below the Shorts.
5. Optional: an in-world "ERRATA" sign or poster in every set, for recognition without breaking the
   "no intro, no logo" rule.

## Sources
- ricksclips-style kit (MIT): https://stickstyle.pages.dev/
- Revid format study: https://www.revid.ai/true-story-cartoon-shorts
- YouMind / Caesar pipeline article: https://youmind.com/landing/x-viral-articles/viral-25d-stickman-claude-kit
- claude-animated-shorts (MIT, Remotion + @remotion/three): https://github.com/mromidev/claude-animated-shorts
- Zack D-style AI pipeline: https://github.com/Anil-matcha/zack-d-films-ai-video-generator
- Remotion three.js rendering and `--gl` modes: https://www.remotion.dev/docs/three
