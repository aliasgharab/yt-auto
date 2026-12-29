# Toon Bible: vertical cartoon story Shorts

The rules for the `toon` format: ~60/90 s vertical Shorts (length arm) where flat 2D cartoon characters act inside
detailed, inked 3D sets while one fast storyteller narrates a story with a trick and a twist.
**For toon Shorts this file overrides `CLAUDE.md`** wherever the two differ. These carry over from
`CLAUDE.md` unchanged: SOUND (code-made audio only; toons use `scripts/toon_sounds.py`, one function per Short), TEXT's safe-area and
`<FitText>` rules (9:16 margins), "no downloads / stock / AI images or audio / other channels'
characters", and the Remotion rules (`interpolate`, `spring`, `Easing`, never CSS animation).

Numbers marked (m) are measured medians from a frame-by-frame study of 19 videos of the reference
format (~33,000 frames; MIT-licensed study kit by @caesarscales, notes in `docs/toon-format.md`).
We match the craft bar; the cast, sets, stories and sound are always our own.

## FORMAT
- 1080x1920, 30 fps, no letterbox. Length by the learn.py arm: ~60 s or ~90 s (2026-12-17 experiment; the
  reference channel's median is 60.5 s, so keep the same pace either way and spend any extra time on more
  story, never on slower shots). Frame 0 is already the hook happening:
  no intro, no title card, no logo. Frame 0 also shows the stakes in the world (a price tag, a count): in the
  Shorts feed it does a thumbnail's job. The script's search-first `hook_text` (at most ~5 words, e.g. "$2 TICKETS,
  $1M PROFIT") is readable IN THE WORLD by 2 s (a sign, a tag, a ticket, a headline), never as a title card or a flat
  overlay. The video ends on a clean punchline held 0.5-1 s after the last word
  (the reference cuts at 0.27 s, but a cut mid-action reads as an accident), or loops into the first line.
- Stack: Remotion + `@remotion/three` (`<ThreeCanvas>`) with three.js. Shared kit in `src/toon/`.
  Each Short is a folder `src/toons/<slug>/`.
- Render: on Kaggle's T4 with `--gl=angle-egl` after installing NVIDIA's GL libraries in the job (~6.5 min per Short,
  see docs/toon-format.md section 3); without a GPU, `--gl=angle-egl` (Mesa llvmpipe) beats `--gl=swangle` ~3.5x.
  Never a GPU mode on the laptop.

## CHARACTERS: 2D cards, our own "Errata toons"
- Drawn with Canvas2D on a 600x1000 card (soles at y = 975, card height 2.25 m) and shown as a
  camera-facing plane in the 3D world, depth-sorted, with a soft contact shadow.
- **Faces stay PURE WHITE in every scene** (m): cards are rendered UNLIT, white base plus a fixed soft
  shade on one side. Scene lights, tints, fog and the colour grade never touch characters.
- **Actors fade, never pop**: anything the face/edge rules need to remove (cropped face, under the
  captions, oversized) fades out by badness averaged over ±8 frames (`alpha`, blob shadow and cast shadow
  fade with it), it never vanishes in one frame and never ghosts half-visible. The Dec 17/18 renders
  showed 1-frame pops from hard culling (lawrobot) and third-step alpha fades (purifierfree); poses are
  evaluated every frame (no every-3rd-frame crowd stepping), and the blink is a smooth 6-frame lid.
- **Head**: one big white disc, slightly wider than tall, no nose. **Outline**: thick dark brush
  stroke `#1B1822`, about 6% of head width, heavier at the bottom. Thin lines vanish at 9:16.
- **Body**: the channel's stick skeleton (`Hero.tsx` proportions, real elbows and knees that bend outward)
  with a thick torso stroke in the outfit colour (the "shirt") and chunky ink limbs, small round hands,
  oval shoes. Clothes are painted on (collar, pockets, buttons, belt).
- **Face** (emotion lives in the brows): eyes = tall ovals (default), thick dashes (bored, sleepy,
  blink), white rings with a dot pupil (shock), flat-lidded halves (angry, smug), `><` (laugh).
  Brows thick, arched, high on the forehead and ALWAYS visible (hats sit on the crown, brows show under
  the brim). Mouth = wide dark D-grin with a tooth row, or a heavy frown. Moustaches sit under where a
  nose would be, beards start below the mouth.
- Faces (`Expr` in `src/toon/cast.ts`, no others exist): neutral, smile, grin, smug, shock, worried, laugh,
  whistle, think, angry, sly, deadpan, wink, bored.
- Arm poses (`Arm`, no others exist): hang, hip, up, wave, point, mouth, ear, shrug, cross, hold, lean. The kit
  knows each pose's elbow; `mouth` and `ear` put the hand in front of the face.
- **Arms turn, never snap**: keep the reference's `makeArms` wiring (`easedArms` in `actor()`), then just name the
  pose an arm wants, `armR: cond ? 'up' : 'hang'`: every switch becomes an 8-frame movement. `arm('R', [[0, 'hang'],
  [B.reveal - 3, 'point']], f)` does the same for one arm by hand. Shorts older than the reference snap: don't copy those. A gesture
  that repeats (a wave, a laugh) blends `armR` -> `armR2` with `mixR` 0..1 as a sine of 15+ frames per cycle
  between two NEARBY poses (up/wave, hold/hip, point/wave); never quantise a blend coarser than 0.02.
  `node scripts/toon_joints.mjs <slug>` lists every arm that snaps.
- Pose fields: `L`/`R` are the SCREEN's left and right; `lean` and `headTilt` in degrees (lean up to ~10, laughs
  included); `look` -1..1; `blink`, `talk`, `mixL`, `mixR` 0..1; `bob` within ±0.008 and `squash` within ±0.03;
  `walk` is the step phase 0..1 from the kit's `walk()` (pass it the distance travelled), -1 = standing.
- Props need a hand that holds them: `phone` with `armL: 'ear'`, `whistle` with `mouth`, `brochureOpen` and `check`
  with both arms on `hold`, anything else in `propHand` with that arm on `hold`, `up`, `point` or `wave`. Never a
  prop on a hanging arm, and never one other than `whistle`/`phone` on `mouth` or `ear`: a mug there covers the eyes. Left-hand props go in `propsL`.
- A NEW cast every Short, told apart by outfit colours, ONE hat or prop, body size and facial hair.
- Slight face glow in post: screen blend at 0.4 opacity (0.16 is invisible).

## WORLD: everything except characters is real 3D
- **Only characters are 2D.** Coins, paper, smoke, dust, sparkles, sweat drops, "!" marks, signs,
  lamps, bugs, confetti: all real 3D geometry with the ink outline. Never flat 2D stickers.
- **The sets are the main attraction.** Real architecture, not boxes: window trim and mullions,
  clapboard, brick, panelled doors, porches, overhangs (6-10 parts per building). Painted Canvas2D
  textures (wood, wallpaper, brick, velvet). Ground is never a flat colour: ruts, tufts, pebbles,
  puddles plus 3D clutter. Clutter in every corner (barrels, crates, sacks, posters on posters,
  bunting, lanterns). Something alive in every set (birds, chickens, a dog, flies, a crowd). Every
  interior has a window or doorway showing more world; every exterior has 4+ depth layers.
- **Ink outline on the world too**: inverted hull, about 5 px near and 3 px far at 1080 wide.
- **Light presets** (`src/toon/lights.ts`): day, golden (warm low sun, violet shade), night (saturated
  readable blue, never dark grey), rain, interior (warm practicals), stage. Light changes with the story.
- Bright overall (m brightness 0.64), **4+ distinct hue families in every frame** (m 3.8):
  complementary costume and prop accents, never a one-colour grade or heavy orange tint.
- Haze fades distance; depth of field softens backgrounds on dialogue (never a dark void).
- **3-6 in-world signs or labels** per Short carrying a joke or a fact (from the script's `signs`),
  in period-appropriate lettering, auto-fit to their board.
- **The trick object** gets the channel accent `#FF2A2A`: ONE hand-drawn red ring at the "You see," beat.
  Avoid that exact red anywhere else, and never use other rings as FX (sound is drawn as 3D notes).
- **The analogy** ("it's like...") is shown literally as its own designed character and small set.
- White flashes: 0-1 per Short, only for a literal light (explosion, lightning, camera flash).

## MOTION: something happens every frame
Targets (m): any motion on 96.6% of frames, local motion 94.6%, dead frames 3.4%, longest still moment
under 0.5 s, a third of the pixels moving on an average frame, a new action starting about every
0.8 s (1.2 per second). Motion is NOT pulsed on syllables: no beat nods or hops.
Every shot stacks **at least 4 of these 7 layers, always A or D, plus F and G**:
- **A. Story action**: the character does exactly what the narrator says, ON that word (0-3 frames before).
- **B. Face**: expression changes every 0.3-0.8 s by meaning; eyes dart; blinks; mouth flaps on quotes.
- **C. Body**: sway, weight shifts, fidgets, held props move, hats wobble.
- **D. Reactors**: others laugh, lean in, walk in, point, fall over.
- **E. Props/FX**: sparks, glints, pours, smoke puffs, steam, glow-ups, paper flutter, impacts.
- **F. Living environment** (always on): water, weather, flames, clocks, birds and bugs, crowds.
- **G. Parallax**: foreground objects pass close to the lens while the camera glides.
Every noun and verb in the narration gets a visual. 3+ characters on screen in at least 25% of frames.

## CAMERA: one continuous flight
- The camera moves on ~83% of frames (m) and never fully parks — but it *lands and holds*: pushes end
  on a readable size (MS/INSERT usually) and hold near-still (0.02-0.08 frame-widths/s drift) while the
  character acts; the 813-framing study behind the 2026-12-17 skill pack caps normal moves at
  ~0.3 fw/s with eases of at least 12 frames, and locks off for payoffs. Two speeds: a **fast eased move
  (0.3-0.6 s)** into each new composition, then a **slow drift with a gentle roll** under the line (roll
  changing on 35-45% of frames), plus ~1.5 px handheld sway and one soft bump on an impact (2026-12-29: `camFromKeys` smooths
  the whole path; sway and bumps are in screen pixels, so a macro shot no longer shakes more than a wide one). Measured on the
  Dec 17/18/20 renders (2026-12-20): the old kit defaults put 18-21% of camera energy in the 3-6 Hz band
  and flipped roll up to 12°/frame inside impact kicks, which read as shake, not energy — the kit
  defaults are calmer now (0.4/0.8 Hz sway at 1.5 px, ±0.45° roll drift, kicks as one bump of
  at most 0.9° and 14 px, for physical impacts only: 1-3 per Short, never for an emotion), the QA shake gate fails a render that drifts back, and a story passes larger
  `hand`/`rollDrift` only for a specific beat. Walk gait is
  driven by **distance travelled**, never by time, so feet stay planted through an ease.
- **New composition every 1.6-2.2 s** (m 2.1 s), made by camera moves, not cuts. Not faster: six Shorts of Dec 2026 changed
  shot every 0.9-1.4 s with the horizon tipping left, then right, and viewers called it shaking. A move takes 12+ frames and
  then HOLDS for at least 1 s; put extra energy into story actions, not into more shots. Key roll is capped at ±1.5° by the kit.
- **The subject is clear**: nothing stands between the lens and what the line is about (walls, desk edges, monitors, the back
  of a sign). Fix the camera angle or the desk, don't fade the character out. A sign that matters is wholly in frame, faces
  the camera and keeps an 8% margin; other signs stay out of close-ups. Text on props, maps and screens sits above y = 1200,
  clear of the caption band.
  **Hard cuts: 0-2 per Short, only on a word onset.**
- **Changing sets**: sets stand far apart, so a camera that travels between them films bare sky and ground. `camFromKeys` handles it:
  a move between keys more than 20 m apart becomes a foreground wipe (10 frames, the new set appears in the middle of the move), and
  it does not count as a hard cut. Pass the camera through whole: a hand-written `camAt` that rebuilds the object must keep `wipe`.
  Only when the scenery on the way IS the shot (the note's flight in the reference) set `fly: true` on the arriving key: 1.5 s per Short.
- Transition toolkit (rotate them): moving dissolve (6-10 frames, both shots moving the same way; the
  most common), pull-back reveal from a macro of a named object, tilt-up reveal (object → face), follow
  the object, orbit (90-180°), foreground wipe, push through a door or window or INTO an object,
  look-through iris (mirror, porthole), speed whip with motion blur, x-ray/cutaway dive.
- Alternate scale: macro → wide → face. Never two medium shots in a row. Head size is usually small
  (m 7% of frame width); close-ups (20-45%) are for reactions and punchlines; a face never fills more
  than 60% of the width.
- **No body-part-only frames** (feet, legs, torso without a face), no hat-only or cropped-face frames, no
  over-zoom, no slow straight-line moves, never an empty set. About 40% of frames may show no face, but
  only as a macro of a named object doing something, inside a move that returns to a character.
- 9:16 framing: visible half-width = d · tan(hfov/2), hfov = 2·atan(tan(vfov/2) · 0.5625): only
  ±0.4-0.9 m at 2-4 m. Keep two-shots within ±0.5-0.7 m of the look point. Aim at the face
  (standing ≈ 1.55-1.6 m, seated ≈ 1.35-1.4 m).
- **Every camera key stays inside the set** (clamp to walls and ceiling; never fly through a wall).
- Shorts UI: faces and key action stay inside the 9:16 safe area (72 px sides, 180 px top, 360 px bottom).
  This is enforced at build time by the kit's `aim()` (`src/toon/motion.ts`): import it, never redefine it per
  Short. `aim()` clamps the face's X/Y/R into the safe rectangle (sides 72, top 180, bottom edge above the
  caption band at y=1240, R ≤ 300 px), so the aimed face cannot start cropped, under the captions or oversized.
  Faces of *other* characters in the shot are still policed by `toon_faces.mjs` afterwards.

## STRUCTURE ON SCREEN
- **Hook**: frame 0 shows the hook sentence happening, the camera already moving fast, and a second
  visual beat (reveal, impact, glow, follow-the-object) by 2.5 s. Never an establishing shot.
- **Mockery quotes**: the speaker's mouth flaps with a gesture; the hero gets a calm reaction face.
- **"You see," stays physical**: a tour of the mechanism, the hero demonstrating, a metaphor prop, a
  flashback in a new set, or the camera diving into what's described (x-ray dive at least once).
- **Ending**: the biggest spectacle of the Short, then reaction faces or an ironic sign, then cut.

## CAPTIONS
- 1-2 words at a time (keep short phrases together: "a million", "him by"), hard swaps on word
  timings with an 88→100% pop. **Lilita One** (SIL OFL), white fill, black outline, centred at
  y ≈ 1250-1350 of 1920, inside the safe area via `<FitText>`. Never over a face: close-ups keep faces
  above y ≈ 1150 (`node scripts/toon_faces.mjs <slug>` checks every frame). Numbers show as numbers
  ("2600", "$12") via the voice script's caption merges.

## SOUND (code-made, see CLAUDE.md SOUND)
- Voice: compressed about 3:1 (5-6 dB loudness range) so every word is equally present; never
  time-stretched (it smears; write a shorter script instead); trimmed on silence only (below -58 dB,
  90 ms guards), never clipping a word. About 3.7 words/s, at most ~6 pauses over 0.3 s.
- Music: one continuous light, playful bed (pizzicato, ukulele-like plucks, light swing), never silent,
  mood shift at the twist, sitting **~20 dB under the voice** (m 19.8 dB). A new score every Short.
- SFX: **~8 hits per 10 s** (m 7.7) peaking ~12 dB under the voice: whooshes on fast camera moves,
  chimes/glock/kalimba notes on reveals, cartoon foley locked to actions (squeaks, bloops, drops,
  scrapes, thuds, register dings). About 1 in 3 scene changes gets a hit, not every one.
- Master: -14 LUFS integrated, true peak -2 dBTP.

## PERFORMANCE
- GPU render (Kaggle) is the default; CPU `swangle` is the fallback, about 3.5 s/frame for a heavy scene
  (a 60 s Short ≈ 1.75 h; measured on the 12-thread laptop: phreak v2, 1658 frames in 41.5 min at `--concurrency=8`), so keep scenes reasonable either way: pixel ratio 1, shadows only from the
  key light, textures at most 2048 px, character canvases redrawn only when pose, face or blink changes.
- Stills for review render on CPU; time frames 0-59 once and fix any scene that is far slower than the rest.

## QA GATE (before the full render)
- Render a low-res proxy of the WHOLE Short (`--scale=0.25`) and run `python3 scripts/qa_motion.py
  <proxy.mp4>`. It must PASS: anything moving ≥ 95%, local motion ≥ 91%, dead frames ≤ 4.5%, longest dead
  stretch ≤ 0.7 s, moving area ≥ 30%, composition change ≤ 2.2 s, hard cuts ≤ 2, **shake gate**: roll flip
  p99 ≤ 4°/frame and camera shake (back-and-forth vibration, px/frame at 1080 wide) ≤ 1.2 typical and
  ≤ 4.5 in the worst 2 s. One-way moves, whips and cuts do not count, however fast. If it fails on shake, calm the
  camera; on hard cuts, cover the set changes at the frames it prints; otherwise add story
  actions, reactors, background life and parallax. Never just add camera wiggle.
- Camera check: `node scripts/toon_camera.mjs <slug>` prints OK (no jolts, no back-and-forth, no flickering or half-transparent
  characters, no blur pops, no face behind the set). `qa_motion.py` works on medians and misses short bursts; this does not.
- Joint check: `node scripts/toon_joints.mjs <slug>` prints OK (no arm jumps between poses in one frame).
- Face check: `node scripts/toon_faces.mjs <slug>` prints OK (no caption over a face, no accidental edge
  crop, no face wider than 60%). The story exports `camAt`, `heads`, `DURATION`; frame shots with `aim()`.
- Stills from the middle of EVERY shot plus every punch word (`node scripts/toon_stills.mjs <Comp> sheet.jpg
  --frames=...` or `--every=30`), tiled into a contact sheet and LOOKED at:
  white faces, brows visible, no hat-only, cropped-face or body-part-only frames, no empty set, captions
  clear of faces, 4+ hue families, signs readable, the trick object's red ring placed right, no camera
  inside a wall. Two review passes minimum.
