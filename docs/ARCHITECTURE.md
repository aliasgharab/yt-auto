# yt-auto Architecture (format-agnostic)

Saved 2026-11-22. This is the pipeline behind the **Errata** channel (formerly Kernel Kids Shorts; handle @ErrataStories)
(`~/projects/yt-auto`, github.com/aliasgharab/yt-auto). Use this doc to
restart it with a different video style (this Remotion film style, long-form, or a new Shorts style).

**Main point:** only the *build* step (script → finished `video.mp4`) depends on the video style.
Ideas, the Notion board, QA, YouTube upload, scheduling, analytics, self-healing and notifications
all work for any format. To change style, write a new **format builder** and register it. The rest stays the same.

---

## 1. Current state (Errata, paused 2026-12-07 for a format switch)

| Item | State |
|---|---|
| GitHub workflows `yt-auto`, `heartbeat`, `doctor` | **Disabled 2026-12-07** (paused by the user to switch to a new video format). Ran 2026-11-22 to 12-07 with `default_format: film`: 13 videos live |
| `pages-build-deployment` (privacy/terms site) | Still on. Keep it: the OAuth consent screen needs it |
| Notion "Content Pipeline" | Nothing pending. The 4 private Needs Approval videos were deleted from YouTube on 2026-11-22 and their rows set to Rejected |
| Secrets / tokens | `YOUTUBE_TOKEN` renewed 2026-11-22 with `youtube.force-ssl` (caption upload); rest unchanged |

**Restart:**
```bash
R=aliasgharab/yt-auto
gh workflow enable yt-auto.yml -R $R
gh workflow enable doctor.yml  -R $R
gh workflow enable heartbeat.yml -R $R && gh workflow run heartbeat.yml -R $R   # cron is unreliable; heartbeat drives it
```
If more than about 7 days have passed, check the YouTube token first: `uv run yt-auto preflight`.

---

## 2. The big picture

```
            ┌──────────── scheduler (GitHub Actions; heartbeat.yml dispatches on time) ────────────┐
            │ preflight 07:15Z │ nightly 07:30Z │ publish every 30 min │ weekly Sun 15:00Z         │
            └────────┬──────────────────┬──────────────────┬───────────────────┬──────────────────┘
                     │                  │                  │                   │
              logins check       IDEA → BUILD → QA     schedule/flip      research + stats + analyze
                                        │                  │                   │
                                        ▼                  ▼                   ▼
   ┌──────────────────────── Notion "Content Pipeline" DB = the ONLY state ─────────────────────────┐
   │ Idea → Scripted → Rendered → Needs Approval → Scheduled → Live    (Rejected / Failed)          │
   │ + "What Works" page (analyst guidance fed back into the script writer)                         │
   └────────────────────────────────────────────────────────────────────────────────────────────────┘
                                        │
                     YouTube Data API: private upload → publishAt at next free slot → public
                     ntfy.sh: ONE push a week, the metrics summary (yt-auto report)
```

The runners are ephemeral, so all state lives in Notion rows. Video files live only in the job dir
until they are uploaded to YouTube as **private**. Approving a row then just sets `publishAt`. Nothing is re-uploaded.

---

## 3. Layers

### 3.1 Control and state: `notion.py`, `pipeline.py`
- `notion.py` is a stdlib-only REST client. A row is a plain dict keyed by Notion property names.
- Columns: Title, Topic, Idea Notes, Status, **Format** (`short` / `long` / add more), Source
  (`auto` / `researcher` / `follow-up` / manual), Job, Hook, Script, QA, QA Notes, Approve, Reject,
  Feedback, Video ID, YouTube URL, Publish slot, Duration, Views 1h…7d, Checkpoints JSON,
  Verdict, Ratio 72h, Series, Alerts (dedupe + state tags: `heal:N`, `err:*`, `qa:*`, `healed`, `requeue:N`),
  Levers (learn.py experiment JSON).
- `pipeline.py` commands: `nightly`, `publish`, `stats`, `research`, `analyze`, `requeue`, `ntfy-topic`;
  `report.py`: `report` (the weekly push).
  A file lock stops two runs from overlapping.

### 3.2 Ideas: `agents.py` (researcher), analytics follow-ups
- The researcher pulls HN, Reddit and YouTube search signals. A helper LLM turns them into new **Idea** rows, deduplicated by title.
- Winners (72 h views ≥ 1.5× the median) create up to 3 follow-up Idea rows per series, in the winner's format
  (a winning film-cut Short makes a follow-up film).
- If there are no Idea rows, the nightly creates `Source=auto` rows and the script writer picks the topic.

### 3.3 BUILD: the format-specific part
`produce()` in `pipeline.py` calls `build(cfg, topic, job, guidance=, feedback=, on_script=, past=, recent=)`
and expects a **job dir** back (contract in §4). Today's builders:

| Builder | Style | Steps |
|---|---|---|
| `build_short` → `duo.py` (**RETIRED 2026-12-07**, `duo.enabled: false`: other people's copyrighted characters, cloned voices and gameplay; rows of Format `short` are closed as Rejected by `produce()`, never built. Film-cut Shorts are unaffected) | Hiro asks / Baymax explains over Minecraft parkour, ≤ 29 s, 9:16 | Claude writes dialogue JSON (`prompts/duo_writer.md`), helper LLM edits it (`duo_editor.md`), similarity guard. Voices are Chatterbox zero-shot clones (RVC/Kokoro behind a flag), tempo, max-seconds cap. `cards.py` makes animated emoji pop-up cards. `captions.py` aligns words with faster-whisper. ffmpeg composites over a random gameplay segment |
| `build(cfg, "long")` | Old slide explainer, 16:9, 6–9 min | `script.py` makes scenes, `render.py` (Pillow, Ayu dark) makes keyframes, `tts.py` (Kokoro) narrates, then captions, then `assemble.py` (ffmpeg xfade), plus `thumbnail.py` |
| `tools/story_test.py` | Single-narrator story / "what if" world, 60–150 s | Test only. Not wired into the nightly |

### 3.4 QA: `agents.qa` → `qa.json`
- Python checks first (ffprobe: duration, resolution, audio present, loudness, word count).
- **Layout check** (Remotion formats: films, film-cut Shorts, compilations): `layout.py` + `film/scripts/probe.mjs`
  measure every visible text box in headless Chrome *before* the render (CPU, no screenshots, every 12th
  frame) and write `job/layout.json`; QA adds its lines (`[fail] layout: frames A-B (s): ... Fix: ...`).
  Text cut off by the frame or its container, text on text, text on a face (Hero's head), a FitText that
  overflows even at its minimum size and cropped film footage fail (when seen on ≥ 2 consecutive samples);
  safe-area overhangs, covered and too-small text are warnings in QA. Details in §6.2.
- Then Claude vision looks at sampled frames (`prompts/qa_vision.md`).
- Verdict is `pass`, `warn` or `fail`. Only `fail` blocks. With `auto_approve: true`, pass/warn rows are approved automatically.

### 3.5 Publish: `youtube.py`, `pipeline.publish`
- After QA the video is uploaded right away as PRIVATE with title, description, tags, SRT captions and an optional thumbnail.
- `publish` gives approved rows the next free slot (`publish.slots`, Toronto time, `min_lead_hours`)
  with `videos.update publishAt`. Rejected rows stay private. Scheduled rows go to Live once their time has passed.
- Quota is 10k units/day, about 1,650 per video (upload plus schedule), so the hard max is about 5 videos/day.

### 3.6 Feedback loop: `analytics.py`, `agents.analyze`
- `stats --due` runs on the 30-min tick and records checkpoints at 1h, 6h, 24h, 72h and 7d.
  From day 4 to day 28 it adds deeper Analytics API metrics (retention, engaged views).
- At 72 h each video gets a verdict (winner / average / loser) against the rolling median of the last 20 **of the same Format**.
  A hook check runs on day 4. Alerts: view-drop streak, policy issues. Cadence rule (currently off).
- Weekly, the analyst rewrites the **What Works** page. `_guidance()` feeds that page, plus recent
  Reject feedback, into the next script prompt. The page's Scoreboard is per format, plus an Experiments section.

### 3.6b Adaptive learning: `learn.py` (format-agnostic)
- **Levers**: each new video tests one arm per lever (default `title_style`, `hook_style`, `length`; per format
  under `learning.formats.<fmt>.levers`). Arms are picked by Thompson sampling (each arm tried `min_trials`
  times first) on reward = `views_weight` × percentile(72 h views) + `retention_weight` × percentile(avg % viewed),
  scored only against the same format, so a new format starts fresh.
- The picks become plain instructions appended to the writer's guidance and are passed as `levers=` to the
  builder (film builds its title from the `title_style` pick). Stored in the Notion column **Levers** (JSON);
  rewards are recomputed from row stats every run, so there is no other state.
- **Live retitles** (SEO / click-through, inside `stats` sweeps): live videos 4–30 days old in the bottom of
  their format get a new title in a different style, grounded in the row's Search Terms (helper model, Claude
  fallback). After 5 days views/day after vs before decides: kept, or the old title comes back. The outcome
  scores that title style. At most `retitle.per_run` per sweep (~51 quota units each).

### 3.6c Notifications: `notify.py`, `report.py`
- The phone gets **one push a week**: `yt-auto report` (weekly job) with subscribers, the week's views, watch
  time and avg % viewed, videos published, best video of 28 days, pipeline health (new / healed / still being
  fixed / ideas queued), what the experiments lead with, and the **format trial**: "N/25 <format> videos
  published (judge it at 25)" until a format has `report.trial_videos` (default 25) videos, then that
  format's median 72 h views and avg % viewed over its last 25. Don't switch formats on fewer.
- Everything else (done, failed, alerts, preflight, thumbnail results, doctor) is `notify.event` = run log only.

### 3.7 Self-healing: `heal.py`, `pipeline.heal_pass`, `doctor.yml` (retry until it publishes)
- `heal.diagnose` classifies a failure: transient, timeout, visual, audio, script, bug, unknown.
- **Transient** (network, 429/5xx, HF download, Claude overload): retried with backoff, then back to **Idea**
  every night (`requeue:N`, no limit). Never sent to the doctor.
- **Timeout**: **Failed** + `err:timeout`; next night resumes from the cached stages (every stage skips finished work).
- **Before the render** (films): the layout check runs on the director's scenes; its failures go back to the
  director once (`film.stage_layout`, `film.layout_repairs`), then the film renders anyway and QA decides.
  Most QA failures so far were text layout, and each used to cost a full CPU re-render.
- **QA fail**: same night, the format's repairer fixes it in place (`repairer_for(fmt, source)`: film →
  `film.repair_film` (script rewrite and/or scene repair, re-render), film-cut Short → `cuts.repair_short`
  (re-cut, then scene repair), compilation → `cuts.repair_compilation`), then QA again. Still failing →
  **Failed** + `qa:<kind>`. `[fail] layout:` lines count as visual (scene repair).
- **Re-renders after a repair only redraw what changed** (`segments.py`, §6.2): the previous render is kept
  (`prev.mp4` + `render.json`), the frames whose fingerprint changed are rendered and spliced in at keyframes,
  and the soundtrack is re-rendered on its own. Anything it can't trust falls back to a full render.
- **Every night** (also non-build days) `heal_pass` retries Failed rows of current formats before new builds:
  oldest first, QA/timeout before bugs, `heal.per_night` rows, only while `heal.budget_min` lasts. After
  `heal.rebuild_after` failed repair nights it rebuilds the topic fresh with every QA failure as feedback.
  `heal.max_nights: 0` = never give up. Success tags the row `healed`.
- On CI the job dir is restored from release `film-<slug>` (script.json) plus the scene code `persist_film` committed.
- **Bug**: **Failed** + `err:bug` + `run:<id>`, nightly exits 1, `doctor.yml` opens a fix PR with a regression
  test (no push). Merging re-queues that run's rows; the heal pass also keeps retrying them.
- `preflight` checks all logins before the nightly runs.

### 3.8 LLM policy: `helper.py`
- Only the Claude subscription costs money. There is no API key: everything runs headless `claude -p`.
- A free helper model (opencode `deepseek-v4.1-flash-free`) runs first for editor, story_editor, research,
  analyze, compilation and retitle. Claude is the fallback. Script *writing* and vision QA always use Claude.

### 3.9 Infra
- GitHub Actions on a public repo (free runners). Big assets (gameplay, voices, models) are in a
  release on the private `yt-auto-assets` repo, fetched by `deploy/ci/fetch_assets.sh`. Heavy setup steps run only for the nightly.
- `heartbeat.yml` is a self-re-dispatching runner that triggers tasks on time, because native cron fires 8–9 h late.
  A `gate` job stops a second nightly on the same day.
- `deploy/systemd/*` has the same schedule as user timers (laptop alternative, not installed).
- Secrets: `CLAUDE_CODE_OAUTH_TOKEN`, `NOTION_JSON`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`,
  `NTFY_TOPIC`, `ASSETS_TOKEN`.

---

## 4. The format contract (what a new style must provide)

A builder is a function:

```python
def build_<style>(cfg, topic: str | None, job: Path | None, *, guidance="", feedback=None,
                  on_script=None, past=None, recent=None) -> Path:
    ...
```

It must:
1. **Write a script** as JSON in `job/script.json`, with at least `title`, `description`, `tags`, plus whatever
   the style needs (lines / scenes / beats). Feed `guidance` (What Works) and `feedback` (reject notes)
   into the prompt. Use `past` / `recent` to avoid repeats (`write_unique_script` shows the pattern).
2. Call `on_script(script, job)` as soon as the script exists, so Notion shows *Scripted* with Hook and Script.
3. **Render** `job/video.mp4` to the YouTube upload spec (reuse `assemble.AUDIO_ARGS`, `COLOR_ARGS` and the encoder fallback).
4. Write `job/metadata.json`: `{title, description, tags, format, duration_s}`. Optional: `job/captions.srt`
   and `job/thumbnail.png` (uploaded for non-Shorts).
5. Write `job/job.json`: `{format, style, created}`. If `job` is passed and `script.json` already exists,
   re-render without rewriting the script (resume / `--from`).
6. Raise on failure. The `heal` layer decides between retry, requeue and Failed.
7. Optional: accept `levers=` (learn.py picks) to act on a pick in code; the instructions already arrive in `guidance`.

Register it in `pipeline.builder_for`. Optionally add a `repairer_for` entry, `repair(cfg, job, qa_notes) -> job`
(fix a QA-failed render in place; without one, healing rebuilds from the topic), and
`learning.formats.<fmt>.levers` for levers that suit the format.

Everything after the job dir (QA, healing, upload, schedule, analytics, learning) needs nothing else.

---

## 5. Switching style: checklist

**Config (`config.yaml`)**
- `formats.<name>`: `size`, `target_words` / `scenes` / `max_seconds` for the new style.
- `channel.niche`, `voice_tone` if the topic changes. Character blocks (`duo.*`) only if the style uses them.
- `publish.slots` and `shorts_per_night`. Rename to `videos_per_night` and lower it for long-form
  (renders are slower, and fewer uploads a day suits long-form).

**Code: the spots where "short" is currently hardcoded (generalise these)**
- Done: `pipeline.builder_for(fmt)` / `repairer_for(fmt, source)` pick the builder and repairer from the row's
  `Format`; new Idea rows and follow-ups get `default_format` (or the winner's format). Add the new style there.
- `pipeline.retired(cfg, fmt)`: formats that must never be built (today: the duo `short`).
- `build_short` adds `#shorts` to the description. Only the Shorts builder should do that.
- `youtube.THUMBNAIL_FOR_SHORTS` / `format != "short"`. Already works for long-form (thumbnail uploads).
- `analytics`: the baseline already filters by Format. Rename user-facing "Shorts" text, and widen the
  hook-check thresholds for long-form (retention at 30 s, not % viewed).
- `agents.YT_QUERIES` and the research prompt: change the search terms for the new style and length.
- `prompts/`: add `<style>_writer.md` and `<style>_editor.md`. Update `qa_vision.md` for the new look.
- QA python checks: allowed duration range and aspect ratio per format.

**CI**
- `yt-auto.yml` nightly setup installs Chatterbox, Applio, whisper and gameplay assets. Put each behind
  the formats in use. A Remotion builder needs `actions/setup-node`, `npm ci` and Chrome headless deps instead.
- Rendering time: GitHub runners have a 6 h job limit. A 3-min Remotion film at 1080p30 on 4 vCPU is
  fine, but measure before setting a count above 1.

---

## 6. The film format (built: `src/yt_auto/film.py`, project in `film/`)

The Remotion project lives in the repo at `film/` (`~/my-film` is a symlink to it). Rules: `film/CLAUDE.md`.
`default_format: film` in `config.yaml` makes nightly and research produce films; a Notion row's
`Format` column (`film` / `short`) overrides it per row. `yt-auto make --format film [--topic ...]` builds one locally,
`yt-auto make --from out/<job>` resumes one (every stage skips what already exists).

| Stage | What runs | Output |
|---|---|---|
| Script | `claude -p` + `prompts/film_writer.md` (narration rules pulled live from `film/CLAUDE.md`), similarity guard, **every source URL checked to load** | `job/script.json` |
| Voice | `film/scripts/make_voice.py` (Chatterbox Turbo + Whisper retry), python from `film.voice_python` or `tools/clone/.venv` | `film/public/voice/<slug>.{wav,json}` |
| Scenes | **Claude Code headless** (`prompts/film_director.md`, model `film.director_model`) writes `film/src/films/<slug>/`, registers the composition, adds the score/SFX, reviews its own stills | `film/src/films/<slug>/film.json` |
| Music | `film/scripts/make_sounds.py` | `film/public/sfx/*.wav` |
| Layout check | `film/scripts/probe.mjs` (every text box on every 12th frame + a fingerprint of every frame, CPU, ~2-3 min); failures go back to the director once (`prompts/film_repair.md`), re-checked | `job/layout.json`, `job/probe.json` |
| Render | `npx remotion render Film<Slug> --gl=swangle` (CPU); after a repair only the changed frames (`segments.py`) | `job/raw.mp4`, `job/render.json` |
| Master | gain to -14.2 LUFS + limiter, then Whisper must hear ≥ 90% of the script | `job/video.mp4` |
| Extras | SRT from line timings (uploaded as captions), `Thumbnail` still → jpg, metadata | `captions.srt`, `thumbnail.jpg`, `metadata.json` |

**Title and description are built in code** (`make_title`, `make_description`), never free-written:
- Title: from the `title_style` lever (learn.py). `explained` = `<Subject> Explained in Under <N> Minutes`,
  N = the real running time rounded up (2:43 → 3); the other styles use the writer's matching title option.
- Description: 1–2 sentence summary, `Sources:` with each checked URL, a one-line disclosure (code-made
  animation/music, synthetic narration), then 3–5 hashtags.

**Fixed 2026-12-07:** the Short cut shows the whole film width (it used to crop ~10% per side and cut off
edge text); `master_audio` also enforces the peak; a Short whose film was rejected publishes on its own;
failed compilations no longer lock their films out; scoreboard medians are per format.

**Schedule (no approval, `auto_approve: true`):** films on `publish.build_days` (Mon/Wed/Fri/Sun nights)
publish at 17:00; each film's vertical Short (`cuts.make_short`: cold open to the cliffhanger + "full story on
the channel", its own Notion row, Source `film-cut`, Series = film title) publishes the next day at 12:00 and
never before its film. The first build night of a month with 4 unused Live films adds an 8-10 min compilation
(`cuts.build_compilation`: voiced intro, chapter cards, films without title cards, chapters in the description).
On CI every film is persisted: its code is committed back and video/script/thumbnails go to release `film-<slug>`.

**QA gates (strict, since nothing waits for a human):** loudness -14±1 LUFS and peak ≤ -0.5 dB, Whisper ≥ 95%
(warn 90-95, fail below), no black gaps > 2 s, no colour but the red accent, letterbox bars, title pattern,
≥ 2 checked sources, hashtags; a 24-frame visual review against the red-placement/framing rules (a visual fail
goes back to the director for a repair + re-render, then the heal pass keeps going); the layout check (text cut off,
text on text, text on a face, FitText overflow; §6.2); a Claude script check for false or defamatory claims
and policy problems. Any fail = not published.

**Thumbnails:** 3 per film (circle / face / case-file stamp), tested hands-off by `thumbtest.py` (Studio's
Test & Compare has no API): from the publish day the thumbnail rotates A,B,C,A,B,C one Pacific day each
(thumbnails.set), and on day 9 each variant is scored by thumbnail CTR from the YouTube Reporting API reach
report (if that API is enabled for the Cloud project) or else by views/day; the winner (A unless another beats
it by > 5%) is set for good and the scores are logged. State: Notion column "Thumb Test". Runs inside
every `stats` pass (the 30-min publish cron).

**Hands-off checklist (nothing needs the PC or a human):** GitHub Actions (public repo: free) runs everything,
driven by heartbeat.yml; auto_approve on; Notion is state; film code/renders persist to the repo/releases
(those commits also keep the repo "active", so GitHub never auto-disables the workflows); the OAuth app is
In production (refresh tokens don't expire weekly); CLAUDE_CODE_OAUTH_TOKEN lasts a year (`claude setup-token`);
Idea rows refill from weekly research and auto topics; failures heal themselves nightly; doctor.yml
fixes code bugs; the only push is the weekly report.

**Free helper model first** (`llm.helper.tasks`): research, analyze, editors, retitles, compilation plan (validated, else
Claude). Script, director, repair, visual QA and the script check stay on Claude.

QA (`agents.qa_review`) knows films: 1920×1080, 100–240 s, 16 frames checked against `prompts/qa_film_vision.md`.
Branding: `tools/branding.py` renders the avatar and banner from `film/src/films/brand/Brand.tsx`.

### 6.1 Running it with the PC off (free)

Everything above runs on **GitHub Actions** (the same `heartbeat.yml` → nightly setup yt-auto already uses).
Nothing needs a GPU.

| Need | Free option used |
|---|---|
| Compute | GitHub-hosted `ubuntu-latest` runners (4 vCPU, 16 GB). Unlimited minutes on a **public** repo; a private repo gets 2,000 min/month (about 40 films at ~45 min each) |
| Voice model | Chatterbox Turbo weights from Hugging Face, cached with `actions/cache` (`~/.cache/huggingface`), plus `narrator.wav` in the `yt-auto-assets` release |
| Rendering | Node 20 + `npm ci` in `film/`. Remotion downloads its own headless Chrome. Cache `~/.cache/remotion` and `node_modules` |
| Scripts | `claude -p` with `CLAUDE_CODE_OAUTH_TOKEN` (the Claude subscription, as today) |
| State and approval | Notion + YouTube private upload; weekly ntfy report |

Estimated job time for one 2.5-minute film on a free runner: setup ~5 min, voice ~10 min, music ~1 min,
Remotion render ~15–30 min (measure the first run), encode and upload ~3 min. That's well under the 6 h limit, so 1 film per nightly is safe.

Backup option if Actions limits ever bite: an **Oracle Cloud Always Free** ARM VM (4 cores, 24 GB RAM, always on)
running the same pipeline with the `deploy/systemd/*` timers. Paid services such as Remotion Lambda or GPU clouds aren't needed.

### 6.2 Layout check and segment re-render (ideas borrowed from the givemotion engine; our own code)

**Layout probe.** `film/src/components/LayoutProbe.tsx` is mounted by `LookFx` (every film, the compilation)
and `ShortCut`. It does nothing unless the render sets the env variable `LAYOUT_PROBE`, which
`film/scripts/probe.mjs` does: it bundles the project and evaluates frames with Remotion's `renderFrames`
(`imageFormat: 'none'`: no screenshots; `gl: swangle`: software GL; scale 0.25) and collects one console line
per frame. On every 12th frame the probe waits until every other `delayRender` handle is cleared, then
records each visible text's on-screen box (via DOM ranges, so FitText, HTML and raw SVG `<text>` alike, after
every transform such as a `Cam` push-in, trimmed to the glyph ink with canvas text metrics), the area clipping
it, its rendered font size and opacity, whether an opaque shape is drawn over it, faces (`data-face` on
Hero's/the Shadow's head), FitText boxes (`data-fit`, `data-fit-overflow`) and video/canvas boxes.
`layout.check` applies the rules (cut, safe, overlap, face, fit, covered, small, crop), groups a problem over
consecutive samples (one sample = warning; text moving through an edge, e.g. a crate on a belt, = warning) and
writes lines with frames, seconds, the text and a fix hint. Run it on any composition:
`yt-auto layout FilmTanstack [--frames 900-1200] [--props p.json]` (or `python -m yt_auto.layout`, which the
director may run itself). A 2.5-min film: ~45 s sampled only, ~2.5 min with every frame fingerprinted.
Toon compositions (three.js canvas, `film/src/toon/`) are not covered: their text is drawn into the canvas.

**Segment re-render.** On every frame the probe also hashes the visible DOM (tags, attributes, text;
subtrees hidden by `display:none`/`opacity:0` such as premounted sequences skipped; React `useId` ids renamed
by order of appearance) plus the content of the images the frame shows. Equal hash = equal pixels, so after a
repair `segments.rerender` re-renders exactly the frames whose hash changed: each run of changed frames is
widened to the previous video's keyframes (x264 IDR, closed GOP; scene cuts usually are keyframes), rendered by
`npx remotion render --frames=a-b --muted` with the same flags as the full render (so the same encoder settings
and SPS/PPS, checked), the old video is split at those keyframes with stream copy and the pieces are
concatenated, then the soundtrack is rendered alone (`--codec=wav`, no frames drawn; audio can't be fingerprinted
reliably because the browser decodes it slightly differently per tab) and muxed. Full render instead when there is
no previous render or fingerprints, the composition/size/fps/length/props/Remotion version changed, a frame
draws into a `<canvas>` (toon, `<Video>`), more than half the film changed, or the segment's encoder settings
differ. `film.segment_render: false` turns it off.

## 7. File map (yt-auto)

```
src/yt_auto/
  __init__.py   CLI (make / qa / ideas / youtube-*), build() long, build_short(), write_unique_script()
  pipeline.py   nightly / publish / stats / research / analyze / requeue; produce(); slots
  duo.py        Shorts dialogue style: script schema, voices, composite
  cards.py      animated emoji pop-up cards        captions.py  whisper word timing -> ASS/SRT
  script.py     long-form scene script              render.py    Pillow keyframes (long)
  tts.py        Kokoro narration                    assemble.py  ffmpeg final encode (YouTube spec)
  thumbnail.py  1280x720 thumbnail                  youtube.py   upload / schedule / stats / analytics
  notion.py     Notion client                       analytics.py checkpoints, verdicts, alerts, guard
  agents.py     researcher, QA, analyst             helper.py    free LLM first, Claude fallback
  heal.py       retry / diagnose / preflight        notify.py    ntfy.sh (send) + event (log only)
  layout.py     layout check (probe.mjs + rules)    segments.py  re-render only the frames a repair changed
  learn.py      levers (Thompson) + live retitles   report.py    weekly metrics push
  prompts/      duo_writer, duo_editor, story_*, qa_vision, research, analyze
tools/          story_test.py, branding.py, make_ref.py, clean_voice.py, rvc/, clone/ (Chatterbox venv)
deploy/         ci/*.sh (assets, fonts, rvc), systemd/*.timer, install.sh
.github/workflows/  yt-auto.yml, heartbeat.yml, doctor.yml
docs/           ci-setup, youtube-setup, analytics, rvc-kaggle, privacy/terms (GitHub Pages)
```
