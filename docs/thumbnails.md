# Topic thumbnails

Every video gets three thumbnails made from **its own frames**, so each one shows that video's subject
(the machine, the trick object, the character's reaction) instead of a fixed template.

| Piece | What it does |
|---|---|
| `src/yt_auto/thumbs.py` | `make(cfg, sc, job, comp, fmt)`: contact sheet → design → render → review → `thumbnail.jpg`, `thumbnail_b.jpg`, `thumbnail_c.jpg` + `thumbs.json` |
| `src/yt_auto/prompts/thumb_designer.md` | Claude (vision, Read only) reads a numbered contact sheet of the finished video and designs three angles |
| `src/yt_auto/prompts/thumb_review.md` | Claude checks the three at phone size next to a gridded source frame and fixes crop, ring and text |
| `film/src/thumbs/ThumbCompose.tsx` | Remotion composition that crops the frame and adds the headline, sub line, red ring and arrow |

## How a thumbnail is made
1. **Contact sheet**: 24 evenly spaced, numbered frames of `job/video.mp4`.
2. **Design**: three angles, each a different hook for the A/B/C test:
   - **object**: the subject filling the frame, a red ring on the one detail that matters;
   - **face**: a character's strongest emotion, close up;
   - **stakes**: the number, the money or the absurd result.
   Each gets a frame, a crop (centre + zoom 1-3), a 1-3 word headline that adds to the title (never repeats it),
   one red accent word, an optional sub line (max 4 words), the text side, and an optional ring / arrow.
3. **Render**: the picked frame is re-rendered clean at full resolution with `remotion still <comp>` (cached in
   `film/public/thumbs/`), then `ThumbCompose` builds the thumbnail: film = 1280x720, Anton, dark scrim, vignette;
   toon = 1080x1920, Lilita One with a thick outline. JPEGs are kept under YouTube's 2 MB limit.
4. **Review**: one pass at phone size. The reviewer sees each source frame with a labelled 0.1 grid, so it can
   correct ring and crop positions exactly; only changed thumbnails are re-rendered.

## In the pipeline
- **Films**: `film.stage_thumbnail` tries topic thumbnails first; any failure (or `film.topic_thumbnails: false`
  in config.yaml) falls back to the template thumbnails (`template_thumbnails`: circled word / big face /
  case-file stamp). Compilations keep the templates.
- **Toon Shorts**: call `thumbs.make(..., fmt="toon", frame_props={"thumb": True}, gl=<toon gl mode>)` from the
  toon builder when it is wired in (see docs/toon-format.md).
- **Upload**: `youtube.upload` sets `thumbnail.jpg` for every format except `short`; `thumbtest.py` rotates
  A/B/C and keeps the winner.
- Cost: two `claude -p` calls (design + review) and 3-6 Remotion stills, about 1.5-2 minutes per video.

Test run (2026-12-08, toon test Short): object "ONE NOTE" with the ring on the whistle, face "IT WORKED?!",
stakes "$12 → $0" on the price sign. Re-run on phreak v2 (2026-12-09): object "TOY WHISTLE", face "HE KNEW",
stakes "$12 → $0" moved by hand to the globe frame, because the designer put the headline on top of an in-world
sign that says the same thing (when a frame already shows the headline's words, pick another frame).
