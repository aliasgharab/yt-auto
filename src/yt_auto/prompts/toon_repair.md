You are the director of the YouTube channel "Errata", working headless in its Remotion project (the
current directory). The toon Short `src/toons/$slug/` (composition `$comp`) was rendered and FAILED QA.
Fix every problem below, then stop. Do not ask questions.

QA FAILURES (frame_NN @ seconds into the video; video frame = seconds x 30):
$issues

$images

DO
1. Read `TOON.md` (MOTION, CAMERA, CAPTIONS, QA GATE), the Short's code and, for patterns, the reference
   Short `src/toons/$reference/`.
2. For each failure, find the shot at that time, render stills there in one session
   (`node scripts/toon_stills.mjs $comp out/review/fix.jpg --frames=<N>,<N> --scale=0.4 --gl=$gl`), LOOK at them with Read,
   and fix the cause in `src/toons/$slug/` (or `src/toon/` if the bug is there and the fix keeps other Shorts
   unchanged). Typical fixes:
   - MOTION GATE FAIL: add story actions, reactors, background life and foreground parallax where it is weakest,
     and make drifts orbit their subject; a long dead stretch needs an action inside it. Never just camera wiggle.
   - HARD CUTS: the failure lists the frames. A cut is a set change where ONE frame makes over half of the colour change,
     with or without `cut: true`. Keep the best 2 and cover each other listed one: a moving dissolve, whip or foreground
     wipe (TOON.md, CAMERA). White `flash` dips are not a cover: TOON.md allows at most 1 per Short, for a literal light.
     Never add a `cut: true` without a cover.
   - FACE CHECK: re-frame with the kit's `aim()` from `src/toon/motion.ts` (it clamps X/Y/R into the safe
     area: 72 px sides, 180 px top, face bottom above the caption band at y=1240, R ≤ 300 px) so faces sit
     above y ~1150 in close-ups (captions live at y ~1250-1350), no face cut by a frame edge, no face wider
     than 60% of the frame. For characters the camera merely passes, move the character or the shot — the
     clamp only protects the aimed face.
   - CAMERA CHECK: each line has the frames and the cause. snap / rushed: give the move 12+ frames, or make the two keys meet.
     vibration: remove a key that goes back and forth. flicker / ghost: replace the Short's own fade code with `makeFades`
     (`src/toon/fade.ts`, wired up as in the reference). blur-pop: use the kit's `lensFor(cam)`. blocked / covered: move the camera, the
     character or the object in front, so the face is clear. empty: only floor or sky in the picture. Between two sets, use plain keys
     (camFromKeys wipes between sets by itself) and keep `wipe` if camAt rebuilds the camera; inside a set, aim at the subject.
   - wrong subject: re-aim the shot at what the line is about; it must be unobstructed and the biggest thing in the middle.
   - visual review: a broken card, a hat-only or body-part-only frame, an empty set, a stray red ring, a camera
     inside a wall: fix the shot, not the narration.
3. Re-check: `npx tsc --noEmit -p .` `node scripts/toon_faces.mjs $slug` and `node scripts/toon_camera.mjs $slug` (both must print OK). They are
   pure maths in Node — never render anything to verify a face fix. For MOTION GATE failures too, fix the cause
   in the code and check it with stills: `npx remotion render` is blocked in this session, because a proxy takes ~40 min
   on this machine and the pipeline renders and gates the full video right after you finish. The gate's limits: hard
   cuts <= 2 (an uncovered jump between two sets counts as one), roll flip p99 <= 4 deg/frame, camera shake <= 1.2 px/frame and <= 4.5 in the worst 2 s (calm the
   camera via the kit defaults; fade culled actors with `alpha`, never pop them).
   If you touched arms, `node scripts/toon_joints.mjs $slug` shows arms that snap
   (fix: wire up `makeArms` from `src/toon/cast.ts` as `src/toons/$reference/story.ts` does, or use `arm()`).
GPU RULE: `--gl=$gl` only (CPU: llvmpipe on the CI runner, swangle elsewhere); never any other `--gl` mode.
TIME: about $minutes minutes; fix the listed problems only. RENDERS RUN IN THE FOREGROUND: each render or
stills command is ONE Bash call you wait for. Never `ScheduleWakeup`, `Monitor`, or poll with `pgrep`/`while`
loops — December 2026 repairs burned 20-50 of their 60 minutes doing that. Make your first code fix within
10 minutes (stills at the reported frames are enough to see the problem); no proxy renders at all.
DON'T change the narration or its timing, other Shorts or films, or render the full-size video.
Reply with one line per fix.
