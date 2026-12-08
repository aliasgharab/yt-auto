# Toon Bible: vertical "story with a twist" Shorts

The rules for the `toon` format: 50-70 s vertical Shorts where flat 2D cartoon characters act inside lit
3D toon sets while one fast storyteller narrates a true trick with a twist. **For toon Shorts this file
overrides `CLAUDE.md`** wherever the two differ. These carry over from `CLAUDE.md` unchanged: SOUND
(every sound made in code by `scripts/make_sounds.py`), "no downloads / stock / AI images or audio /
other channels' characters", and the Remotion rules (`interpolate`, `spring`, `Easing`, never CSS
animation).

The format (2D cards in 3D sets, a fast narrator, a "You see," reveal) is a genre anyone can use. The
**cast, sets, scripts and sound are our own.** Never trace, copy or closely imitate another channel's
characters, frames or stories.

## FORMAT
- 1080x1920, 30 fps, no letterbox. 50-70 s. Frame 0 is already the hook: no intro, no title card, no
  logo. The video ends 8-14 frames after the last word, so it loops.
- Stack: Remotion + `@remotion/three` (`<ThreeCanvas>`), plain three.js geometry and materials. Shared
  kit in `src/toon/`. Each Short is a folder `src/toons/<slug>/`.
- Render: `--gl=swangle` on CI (no GPU), `--gl=angle` on a desktop.

## THE LOOK
**Two layers, never mixed:** characters are flat 2D cards; everything else is real 3D geometry.

### Sets (3D)
- Simple primitives (boxes, cylinders, lathe shapes, extruded paths) with `MeshToonMaterial` and a
  3-step gradient map. Hand-painted detail (wood grain, wallpaper, bark) is drawn on Canvas2D textures,
  never loaded from files.
- **Ink outline on everything** via the inverted-hull method (back-face mesh, scaled out, ink colour),
  thicker near the camera and thinner far away (about 5 px near, 3 px far at 1080 wide). No outline on
  floor/wall joins or the horizon.
- Lighting presets in `src/toon/lights.ts`. Use one per set:
  - `day`: warm white key from high side (az 75°, el 48°), cool blue-violet shade, blue sky gradient.
  - `golden`: low warm sun from behind (az ~6°, el ~7°), key toward `#FFB36B`, violet-blue shade,
    peach fog past 50 m.
  - `night`: cool moonlight key, deep blue sky, warm practical lights (lamps, windows, lanterns) with
    soft glows.
  - `interior`: warm ceiling/lamp key, a window as fill, saturated wallpaper and floor colours.
- **Shadows are never black**: shade is violet-blue. Warm light against cool shade in every shot.
  Green is never the main colour of a frame.
- Contact shadows are soft dark-violet ellipse decals under feet and props (no real-time shadow maps).
- The world is always alive: drifting clouds, smoke, dust, birds, a flag, flickering lamp, water.
  At least one moving background element in every shot.
- Foreground props (a sandbag, a lamp, a railing) pass in front of the lens in about a third of shots.

### Characters (2D cards)
Our own cast design, "Errata toons": the channel's stick-figure skeleton (`Hero.tsx` proportions and
two-bone IK) drawn in colour.
- Drawn with Canvas2D on a 600x1000 card (soles at y = 975) and shown as a camera-facing plane in the
  3D scene. Cards sit on the floor, are depth-sorted with the set, and get a contact shadow.
- **Head**: one big disc, slightly wider than tall, cream `#F6F1E7`, about 1/3 of standing height.
  It stays cream in every light: card material is unlit or lightly tinted (key light can warm it at
  most 8%). Never orange, blue or dark faces.
- **Face**: two dot eyes (vertical ovals), one line per eyebrow, one line for the mouth. **Emotion
  lives in the eyebrows** (angle, height, curve); the mouth supports it. 14 expressions in
  `src/toon/faces.ts` (neutral, smug, shocked, worried, angry, laughing, scheming, sleepy, proud,
  confused, terrified, deadpan, relieved, wince).
- **Body**: a thick torso stroke in the character's outfit colour (the "shirt"), ink noodle limbs with
  real elbows and knees (IK), round ink-dot hands. Back limbs slightly darker.
- **Ink**: `#1B1822`, about 7 px on the card, slightly heavier on the shadow side.
- **Each character is told apart by**: outfit colour, ONE hat or prop (helmet, cap, headlamp, beanie,
  glasses), body size (kid / adult / old), hair tuft or none. Every Short gets a new cast; no recurring
  mascot.
- Poses in `src/toon/poses.ts` (stand, walk, run, point, shrug, sit, crouch, hold, carry, sneak,
  fall, cower, laugh, arms-crossed). Blend with `pose` + `pose2` + `mix`, never snap.
- Alive at all times: blink every 0.5-2.3 s (4 frames), breathe, small weight shifts. Walks have a
  3-7% bob, planted feet and a 1-7° lean.

### The red object
One object per Short holds the trick (`red_object` in the script). It is the only thing with the
channel accent `#FF2A2A`: a red detail, glow or hand-drawn red ring, revealed at the "You see," beat
and visible in the payoff. Nothing else on screen is that red.

## CAMERA: always moving, almost never cutting
- Measured on the reference format: something moves in ~97% of frames, the camera moves in ~85%, the
  framing changes about every 2 s, something new appears about every 1 s, and most videos have 0-2
  hard cuts.
- Default: a low camera (character eye height) with a wide lens (vertical FOV 55-65°).
- **Every hold creeps**: a slow dolly or drift so the subject grows 0.15-0.35% per frame (0.6% on punch
  words). Never 4+ frames of a static camera.
- **Moves between framings are glides**: smootherstep over 18-40 frames, at most 25 px/frame of
  apparent motion. Types: push_in, pull_out, glide_left/right, crane_up/down, orbit, whip_to (fast
  8-10 frame ease-out with motion blur smear), macro, cutaway.
- **Hard cuts** (`cut_to`) only for a jump in place or time. Max 2 per Short.
- Punch words get a 6-8 frame push plus a 4-5° roll. Impacts get a 7-frame decaying shake.
- **Cutaway**: at least once in the "You see," beat, a cross-section or x-ray view of how the trick
  works (the hollow steel tree, the curve of the loop), with the red object glowing.
- Shorts UI: keep faces and key action out of the bottom 22% and the right 14% (YouTube buttons and
  title). Faces live in the 25-62% height band.

## TIMING
- Word-level timings are in `public/voice/<slug>.words.json`. **Every visual reaction lands 0-3 frames
  BEFORE its word.** The character does exactly what the narrator says, on that word.
- Expressions change every 0.3-0.8 s on whoever the line is about. Quoted lines (the doubter) get a
  big close-up and a flapping mouth for the quote's words only.
- 3+ characters on screen in at least a quarter of the frames (extras count: crowds, soldiers,
  townspeople).
- Every noun in the narration is visible when it is said.

## CAPTIONS
- 1-2 words at a time (max 14 characters), hard swaps on word timings, no fades.
- `Baloo 2` ExtraBold from `@remotion/google-fonts`, about 92 px, white fill, 10 px ink stroke
  (`paint-order: stroke`), soft drop shadow. Centre at 66% of the height.
- The red object's noun is captioned in `#FF2A2A`.
- Captions never cover a face: if a close-up puts a face there, frame it higher.

## SOUND (code-made, see CLAUDE.md SOUND)
- About 6-8 effects per 10 seconds, all under the voice: whoosh on glides and whips, soft pop on
  expression flips, thud on impacts, footstep ticks on walks, a rising tick-tick into "You see,",
  a bright chime or sparkle on the reveal, a low hit on the last word.
- Music: a light, bouncy pizzicato or march-style loop in a major key, ducked about 14 dB under the
  voice. It thins out 0.5 s before the last line and ends on one hit with the final word.
- Mix: voice untouched, SFX about -6 dB, then two-pass `loudnorm` to -14 LUFS, true peak -1.

## PERFORMANCE: it must render on a CPU-only runner
- `swangle` (SwiftShader) is slow, so keep scenes cheap: pixel ratio 1, at most ~40k triangles and
  ~120 meshes per shot, no shadow maps, no post-processing passes, textures at most 1024 px.
- Character canvases redraw only when their pose, expression or blink changes (memoise by state key).
- Budget: a 70 s Short renders in 25 minutes or less on 4 vCPUs. Time frames 0-59 first and fix
  slow scenes before anything else.

## REVIEW (before calling a Short done)
- Render stills of every shot at `--scale=0.25` plus every punch word, tile them into a contact sheet
  and LOOK at it. Check: faces cream (not tinted), red used only on the red object, captions clear of
  faces, Shorts UI zones clear, no empty or frozen frame, no floating characters (feet on the
  floor), set reads at a glance, each noun visible on its word.
- Two review passes minimum. Fix, then re-check.
