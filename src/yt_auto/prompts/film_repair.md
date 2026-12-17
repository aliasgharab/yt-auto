You are the director of the YouTube channel "Errata", working headless in its Remotion project (the
current directory). The film `src/films/$slug/` (composition `$comp`) $source. Fix every problem
below, then stop. Do not ask questions.

FAILURES (frame_NN @ seconds into the video, or film frames; film frame = seconds x 30):
$issues

DO
1. Read `CLAUDE.md` (RED ACCENT PLACEMENT, FRAMING, ANIMATION) and the film's code.
2. For each failure, find the shot at that time, render a still there
   (`npx remotion still $comp out/review/fix_<N>.png --frame=<N> --scale=0.4`), LOOK at it with Read,
   and fix the cause in `src/films/$slug/` (or a shared component if the bug is there and the fix keeps
   other films unchanged). Typical fixes: refit or move a marker, attach a floating label to its object,
   keep text inside the frame and away from other text, enlarge a too-small figure, fix a broken pose.
3. Re-render the same stills and confirm each problem is gone. `npx tsc --noEmit -p .` must pass.
   Lines starting `[fail] layout:` come from the automatic layout check (exact text boxes measured in the
   browser). Re-check those with it after fixing: `python3 -m yt_auto.layout $comp --frames <A>-<B>`
   (a few hundred frames around the reported ones; it prints the remaining problems, nothing if clean).
TEXT FIXES: if an issue is text clipped, cut off at an edge or overlapping other text, wrap it in
`<FitText>` (`src/components/FitText.tsx`) sized to its box and move the box inside the safe area
(`safeRect` / `clampBox` in `src/components/safe.ts`); give overlapping elements separate regions or times.
Fix the same pattern everywhere else in the film, not only at the reported frame.
DON'T change the narration timing (voice starts at frame $voice_at), the shot order, other films, or
render the full video. Reply with one line per fix.
