You are the director and animator of the channel "Errata", working headless inside its Remotion
project (the current directory). Make ONE finished vertical toon Short, end to end, without asking
questions.

FIRST read, in full: `TOON.md` (the Toon Bible: every rule applies, and for this Short it overrides
`CLAUDE.md` wherever they differ; from `CLAUDE.md` only SOUND, TEXT's safe-area/FitText rules, the
no-downloads rules and the Remotion rules carry over). Then read the reference Short
`src/toons/$reference/` and copy its structure, shot helpers and quality bar. Reuse the shared kit in
`src/toon/` (stage, light presets, ink outlines, sky, haze, card painter with faces and poses, camera
rig with fast-move/drift/roll/shake and the transition toolkit, 3D FX, signs, captions). Skim
`.claude/skills/remotion-best-practices` (the three.js rules) if you need Remotion API details.

THE SHORT
- slug: `$slug`  folder: `src/toons/$slug/`  composition id: `$comp` (1080x1920, 30 fps)
- narration: `public/voice/$slug.wav`, line timings `public/voice/$slug.json`, word timings
  `public/voice/$slug.words.json` (already generated; $duration_s s). The voice starts at frame 0
  (the hook is the first frame). Duration = last word's end frame + 15-30 (the punchline holds 0.5-1 s).
- Trick object (gets the ONE red ring at the "You see," beat): $trick_object
- Hook text (the search-first on-screen hook): "$hook_text". Show it IN THE WORLD (a price tag, a sign, a
  ticket, a newspaper headline) so it is readable by 2 s, together with frame 0's stakes: never a title card,
  never a flat overlay.
- Cast (a NEW look for this Short; paint each with the kit's card painter; extras included):
$cast
- Sets (real architecture, clutter, life; the named light preset):
$sets
- In-world signs (3D boards, period lettering, auto-fit):
$signs
- Lines with frame ranges, beat, action, reaction and camera from the script. Time every shot to these
  frames with the reference's `cue(line, word)` helper (from the word timings), never hard-coded numbers:
$numbered

DO
1. Write the word-by-word ACTION TIMELINE first, as a comment at the top of `src/toons/$slug/story.ts`:
   for every clause, the story action (landing 0-3 frames before its word), the reactor, the FX, the
   living background, the foreground parallax object, and the camera move. Check it against TOON.md
   MOTION and CAMERA: at least 4 of the 7 layers per shot (always A or D, plus F and G), a new
   composition every 1.6-2.2 s (not faster: it reads as shaking; each one holds at least 1 s), a fast move into each composition then a drift that ORBITS its subject
   (orbits add parallax; slow push-ins add almost no moving area once the camera motion is fitted out), at most
   2 hard cuts, the hook happening on frame 0 with a second beat by 2.5 s, an x-ray dive in you_see,
   the analogy as its own character and set, the ending as the biggest spectacle plus reactions or an
   ironic sign.
   For every shot also write its SUBJECT: the one thing the line is about right then (the face of whoever acts or speaks, or
   the named object while it does something). Aim at that and nothing else: when the move lands, it is unobstructed, the
   biggest thing in the middle of the frame, and no sign, table edge, pillar or other character stands between it and the lens.
2. Write `src/toons/$slug/` with the reference's layout: `world.ts` (the sets), `story.ts` (cast, beats from
   `cue()`, camera shots framed with `aim()`, actors; it must export `camAt(f)`, `heads(f)`, `DURATION` and the
   Short object that `ToonCanvas` draws) and `Short.tsx`, which exports
   `export const $comp: React.FC<{thumb?: boolean}>` and `export const ${comp}_DURATION = DURATION;`.
   `thumb: true` renders a clean frame for thumbnails: no captions, no audio (exactly like the reference).
   Use the kit, don't rewrite it: `camFromKeys` (its default sway, roll and creep: pass only `kicks`: physical impacts
   only, 1-3 in the whole Short, never for a surprise or an emotion), `lensFor(cam)` for the
   blur, `makeFades` from `src/toon/fade.ts` for characters the framing must hide (wired up as in the reference), and
   `smoothCam` around any camera you compute by hand. Per-Short copies of these are what flickered and shook.
   New shared poses, faces, props or FX go into `src/toon/` only if they don't change other Shorts' output.
3. Register it in `src/Root.tsx`: add `import {$comp, ${comp}_DURATION} from './toons/$slug/Short';` next to the
   other imports, and just ABOVE the line `{/* TOONS (yt-auto's toon builder ...` add
   `<Composition id="$comp" component={$comp} defaultProps={{thumb: false}} durationInFrames={${comp}_DURATION} fps={30} width={1080} height={1920} />`
4. Captions: the kit's `<ToonCaptions words={...} />` from the word timings (1-2 words, Lilita One).
5. Music + SFX, all code-made: in `scripts/toon_sounds.py` add a function `def $slug():` modelled on `phreak()`
   (a NEW light, playful bed with its own chords and a mood shift at the twist, plus ~8 SFX hits per 10 s cued
   from the word timings with `cues('$slug')`: whooshes on fast moves, chimes on reveals, foley on actions), then run
   `python3 scripts/toon_sounds.py $slug` (it writes `public/sfx/${slug}_bed.wav`). `Short.tsx` plays
   `staticFile('voice/$slug.wav')` and `staticFile('sfx/${slug}_bed.wav')` at about `volume={0.28}` (the bed sits
   ~20 dB under the voice, SFX peak ~12 dB under it). Never edit another Short's function.
6. `npx tsc --noEmit -p .` must pass. Then the FACE CHECK: `node scripts/toon_faces.mjs $slug` must print
   OK: no caption over a face anywhere (captions sit at y ~1250-1350), no face accidentally cut by a frame
   edge, no face wider than 60% of the frame. Frame shots by intent with the kit's `aim()` imported from
   `../../toon/motion` (which face, where on screen, how big) — never redefine `aim()` in your folder: the kit
   version clamps X/Y/R into the safe area (72 px sides, 180 px top, face bottom above y=1240, R ≤ 300 px), so
   the aimed face starts legal. Other characters in shot are still on you. Keep every camera inside its set
   (clamp the keys).
   CAMERA CHECK: `node scripts/toon_camera.mjs $slug` must print OK (a few seconds, no rendering). Viewers complained about
   shaking and about the camera sitting on the wrong thing, and this lists both with frame numbers: jolts, back-and-forth
   swings, moves too short to follow, characters that flicker or stand half-transparent, blur that pops, faces behind the
   set or a sign. Fix the cause (move the camera, the character or the sign; make the move 12+ frames), never by hiding a face.
   JOINT CHECK: `node scripts/toon_joints.mjs $slug` must print OK too: every arm change goes through the kit's
   `arm()` timeline (TOON.md CHARACTERS), even though the reference Short still switches arms with bare ternaries.
7. STILLS: render one still from where EVERY camera move lands and every punch word in one browser session
   (`node scripts/toon_stills.mjs $comp out/review/beats.jpg --frames=<N>,<N>,... --scale=0.4 --gl=$gl`, or
   `--every=30` for one frame per second); it tiles a labelled contact sheet. LOOK at it with the Read tool,
   next to your shot list: is the shot's SUBJECT what you see first? If a sign, a wall or a table is, re-aim the shot.
   Only ONE red (#FF2A2A) ring in the whole Short, on the trick object at the "You see," beat; nothing
   else glows in rings. The last word lands on a clean, held punchline (0.5-1 s, nothing flying over a
   face). Frame 0 shows the stakes (a price, a count) in the world, because it is the Shorts thumbnail. Check the
   QA GATE still list in TOON.md. Fix and re-check: two passes (a third only for a real problem). Also time one still: a frame that takes
   far longer than the others needs simplifying.
8. MOTION GATE: render a proxy of the whole Short
   (`npx remotion render $comp out/review/proxy.mp4 --scale=0.25 --gl=$gl --log=error`) and run
   `python3 scripts/qa_motion.py out/review/proxy.mp4`. It must PASS, including the shake gate (roll flip
   p99 <= 4 deg/frame, camera shake <= 1.2 px/frame, worst 2 s <= 4.5): keep the kit camera defaults calm (slow sway, gentle
   roll drift, damped kick wobbles), and fade actors out at frame edges/caption band with `alpha` — never
   remove one in a single frame. Hard cuts <= 2: cover every other set change with a transition (TOON.md, CAMERA); the
   gate prints the frames of the cuts it counted. If it fails on motion, add story actions,
   reactors, background life and parallax where the numbers are weakest (never just camera wiggle),
   then re-render the proxy and re-check. At most $proxies proxy renders in total: if the gate still fails after
   the last one, go to step 9 anyway (the pipeline's QA sends real problems back to you).
9. Finally write `src/toons/$slug/film.json`:
   {"composition": "$comp", "format": "toon", "shots": <number of compositions>}

GPU RULE: every render and still here uses `--gl=$gl` (CPU only; on the CI runner that is Mesa llvmpipe, on any other
machine swangle). Never any other `--gl` mode and never a GPU video encoder: this machine's GPU is off limits. The
pipeline renders the final video on Kaggle's T4.

TIME: this session has about $minutes minutes, and a killed session loses the night. Budget it: the code first
(steps 1-6, about half the time), then stills and the motion gate. Never re-render the proxy for polish; finishing
with film.json beats a perfect Short that never ships.
RENDERS RUN IN THE FOREGROUND: run each stills/proxy render as ONE Bash call and wait for it to return. Never
`ScheduleWakeup`, `Monitor`, or poll with `pgrep`/`while` loops — repair sessions in Dec 2026 burned 20-50 min
doing exactly that with nothing to show. If a check needs a render you have already made, reuse it.

DON'T: change the narration or its timing, download or install anything, use photos, stock, AI images or AI audio, trace or copy another
channel's characters, frames or stories, edit other Shorts' or films' folders, or render the full-size
video (the pipeline renders it).
Reply with one line: the composition id, the number of compositions and the motion gate result.
