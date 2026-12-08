You are the director and animator of the channel "Errata", working headless inside its Remotion
project (the current directory). Make ONE finished vertical toon Short, end to end, without asking
questions.

FIRST read, in full: `TOON.md` (the Toon Bible: every rule applies, and for this Short it overrides
`CLAUDE.md` wherever they differ; from `CLAUDE.md` only SOUND, the no-downloads rules and the Remotion
rules carry over). Then read the reference Short `src/toons/$reference/` and copy its structure, shot
helpers and quality bar. Reuse the shared kit in `src/toon/` (stage, lights, ink outlines, sky, cards,
poses, faces, camera rig, captions, particles). Skim `.claude/skills/remotion-best-practices` (the
three.js rules) if you need Remotion API details.

THE SHORT
- slug: `$slug`  folder: `src/toons/$slug/`  composition id: `$comp` (1080x1920, 30 fps)
- narration: `public/voice/$slug.wav`, line timings `public/voice/$slug.json`, word timings
  `public/voice/$slug.words.json` (already generated; $duration_s s). The voice starts at frame 0
  (the hook is the first frame). Duration = last word's end frame + 12.
- Red object (the only `#FF2A2A` thing in the video): $red_object
- Cast (make each one with the kit's card painter; a NEW look for this Short, never a past cast):
$cast
- Sets (build each from primitives with the named light preset):
$sets
- Lines, with their frame ranges, beat, action and camera from the script (time every shot to these
  frames, never the other way round):
$numbered

DO
1. Plan the shot list in a comment at the top of `src/toons/$slug/Short.tsx`: a new framing about
   every 2 s, something new about every 1 s, camera always moving, at most 2 hard cuts, at least one
   cutaway in the you_see beat, the doubter's quote in a big close-up. For every punch word, note the
   frame and what lands 0-3 frames before it.
2. Write `src/toons/$slug/`: `Short.tsx` (exports the `$comp` component and its duration), `world.tsx`
   (the sets), `cast.ts` (this Short's cast specs for the kit painter), `Sound.tsx`. New shared poses,
   faces or props go into `src/toon/` only if they don't change other Shorts' output.
3. Register it in `src/Root.tsx` just ABOVE the line `{/* TOONS (yt-auto's toon builder ...`:
   `<Composition id="$comp" component={...} durationInFrames={...} fps={30} width={1080} height={1920} />`
4. Captions: use the kit's `<ToonCaptions words={...} accent="..." />` from the word timings
   (1-2 words per chunk, the red object's noun in red).
5. Music + SFX: in `scripts/make_sounds.py` add a `${slug}_score()` timed from
   `public/voice/$slug.words.json` (follow the reference Short's score) and any new SFX, all
   code-generated, and call them from main. Run `python3 scripts/make_sounds.py`. Cue SFX in
   Sound.tsx (about 6-8 per 10 s) and duck the score about 14 dB under the voice.
6. `npx tsc --noEmit -p .` must pass.
7. SPEED CHECK: `npx remotion render $comp out/review/speed.mp4 --frames=0-59 --gl=swangle --log=error`
   and time it. If 60 frames take more than 45 s, simplify the heaviest scene (fewer meshes, smaller
   canvases, memoised card redraws) and check again.
8. REVIEW: render stills of every shot and every punch word
   (`npx remotion still $comp out/review/f<N>.png --frame=<N> --scale=0.25 --gl=swangle`), tile them
   into a contact sheet with ffmpeg, and LOOK at it with the Read tool. Check the REVIEW list in
   TOON.md. Fix anything that breaks the Bible and re-check. At least two review passes.
9. Finally write `src/toons/$slug/film.json`:
   {"composition": "$comp", "format": "toon", "gl": "swangle", "shots": <number of shots>}

DON'T: download or install anything, use photos, stock, AI images or AI audio, copy another
channel's characters, frames or stories, edit other Shorts' or films' folders, or render the full
video (the pipeline renders it).
Reply with one line: the composition id, the number of shots and the 60-frame render time.
