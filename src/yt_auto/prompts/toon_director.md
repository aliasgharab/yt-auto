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
- Trick object (gets the red ring/glow at the "You see," beat): $trick_object
- Cast (a NEW look for this Short; paint each with the kit's card painter; extras included):
$cast
- Sets (real architecture, clutter, life; the named light preset):
$sets
- In-world signs (3D boards, period lettering, auto-fit):
$signs
- Lines with frame ranges, beat, action, reaction and camera from the script. Time every shot to these
  frames, never the other way round:
$numbered

DO
1. Write the word-by-word ACTION TIMELINE first, as a comment at the top of `src/toons/$slug/Short.tsx`:
   for every clause, the story action (landing 0-3 frames before its word), the reactor, the FX, the
   living background, the foreground parallax object, and the camera move. Check it against TOON.md
   MOTION and CAMERA: at least 4 of the 7 layers per shot (always A or D, plus F and G), a new
   composition every 2.2 s or less, a fast move into each composition then a drift with roll, at most
   2 hard cuts, the hook happening on frame 0 with a second beat by 2.5 s, an x-ray dive in you_see,
   the analogy as its own character and set, the ending as the biggest spectacle plus reactions or an
   ironic sign.
2. Write `src/toons/$slug/`: `Short.tsx` (exports the `$comp` component and its duration), `world.tsx`
   (the sets), `cast.ts` (this Short's cast specs), `Sound.tsx`. New shared poses, faces, props or
   FX go into `src/toon/` only if they don't change other Shorts' output.
3. Register it in `src/Root.tsx` just ABOVE the line `{/* TOONS (yt-auto's toon builder ...`:
   `<Composition id="$comp" component={...} durationInFrames={...} fps={30} width={1080} height={1920} />`
4. Captions: the kit's `<ToonCaptions words={...} />` from the word timings (1-2 words, Lilita One).
5. Music + SFX: in `scripts/make_sounds.py` add a `${slug}_score()` (a NEW light, playful bed with a
   mood shift at the twist) and any new SFX, all code-generated, timed from
   `public/voice/$slug.words.json`, and call them from main. Run `python3 scripts/make_sounds.py`.
   Cue about 8 SFX per 10 s in Sound.tsx (whooshes on fast moves, chimes on reveals, foley on actions);
   the bed sits about 20 dB under the voice, SFX peak about 12 dB under it.
6. `npx tsc --noEmit -p .` must pass. Then the FACE CHECK: export `camAt(f)`, `heads(f)` and `DURATION`
   from your story module (see the reference) and run `node scripts/toon_faces.mjs $slug`. It must print
   OK: no caption over a face anywhere (captions sit at y ~1250-1350), no face accidentally cut by a frame
   edge, no face wider than 60% of the frame. Frame shots by intent with the reference's `aim()` helper
   (which face, where on screen, how big) instead of guessing camera positions, and keep every camera
   inside its set (rooms are rooms: clamp the keys).
7. STILLS: render one still from the middle of EVERY shot and every punch word in one browser session
   (`node scripts/toon_stills.mjs $comp out/review/beats.jpg --frames=<N>,<N>,... --scale=0.4`, or
   `--every=30` for one frame per second); it tiles a labelled contact sheet. LOOK at it with the Read tool.
   Only ONE red (#FF2A2A) ring in the whole Short, on the trick object at the "You see," beat; nothing
   else glows in rings. The last word lands on a clean, held punchline (0.5-1 s, nothing flying over a
   face). Frame 0 shows the stakes (a price, a count) in the world, because it is the Shorts thumbnail. Check the QA GATE still list in
   TOON.md. Fix and re-check; at least two passes. Also time one still: a frame that takes far longer
   than the others needs simplifying.
8. MOTION GATE: render a proxy of the whole Short
   (`npx remotion render $comp out/review/proxy.mp4 --scale=0.25 --gl=swangle --log=error`) and run
   `python3 scripts/qa_motion.py out/review/proxy.mp4`. It must PASS. If it fails, add story actions,
   reactors, background life and parallax where the numbers are weakest (never just camera wiggle),
   then re-render the proxy and re-check.
9. Finally write `src/toons/$slug/film.json`:
   {"composition": "$comp", "format": "toon", "shots": <number of compositions>, "qa_motion": <the gate's numbers>}

DON'T: download or install anything, use photos, stock, AI images or AI audio, trace or copy another
channel's characters, frames or stories, edit other Shorts' or films' folders, or render the full
video (the pipeline renders it on the GPU).
Reply with one line: the composition id, the number of compositions and the motion gate result.
