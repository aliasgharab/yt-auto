# yt-auto Architecture (format-agnostic)

Saved 2026-11-22. This is the pipeline behind the **Errata** channel (formerly Kernel Kids Shorts; handle @ErrataStories)
(`~/projects/yt-auto`, github.com/aliasgharab/yt-auto). Use this doc to
restart it with a different video style (this Remotion film style, long-form, or a new Shorts style).

**Main point:** only the *build* step (script → finished `video.mp4`) depends on the video style.
Ideas, the Notion board, QA, YouTube upload, scheduling, analytics, self-healing and notifications
all work for any format. To change style, write a new **format builder** and register it. The rest stays the same.

---

## 1. Current state (Errata, RUNNING headless in the cloud since 2026-12-13)

| Item | State |
|---|---|
| GitHub workflows `yt-auto`, `heartbeat`, `doctor` | **Enabled, heartbeat chain restarted 2026-12-13** (was disabled 2026-12-07→12-13 for the format switch; before that ran 2026-11-22 to 12-07 with `default_format: film`: 13 videos live). To pause again: `gh workflow disable yt-auto.yml heartbeat.yml doctor.yml` and cancel the running heartbeat |
| New format | **Toon Shorts** (live since the 2026-12-13 restart): 90 s vertical cartoon stories, 3D sets in three.js inside Remotion (`film/src/toons/`), voiced + rendered on Kaggle's free T4 with CPU fallbacks. Stories: "any system with a flaw". Plan and measurements: `docs/toon-format.md`. The documentary films (§6) are replaced by toons |
| Cloud hardening (2026-12-12 review) | Orphan sweeper for killed nightlies (`pipeline._sweep_orphans`); preview-upload failure fails the build instead of stranding the row; publish rescues missing renders from the `toon-<slug>` release and counts failures (`pub:n`, alert, then Failed for heal); voice wav persisted to the release; incremental persist after voice/scenes (release-only after a failure, never un-type-checked code to main); ONE Actions concurrency group for all tasks (cross-runner slot races); heartbeat checks native cron per task; ntfy refuses an invented topic on CI and a failed weekly push reddens the run; director subprocesses get secret-free envs; pinned claude-code/kaggle (`--with six`); gameplay bundle skipped while duo is retired; assets-release preflight check. **Opencode fallback (2026-12-13):** Claude → opencode free models for every JSON task when usage is exhausted (cloud-hosted, laptop-off; directors requeue); preflight-checked |
| `pages-build-deployment` (privacy/terms site) | Still on. Keep it: the OAuth consent screen needs it |
| Notion "Content Pipeline" | All 41 Idea rows switched to Format `toon` (2026-12-09). Nothing else pending |
| Channel | Rebranded in the toon style on 2026-12-09 (avatar, banner, text; `tools/branding.py`). Cross-posting to TikTok and Instagram through Zernio is set up (`docs/social.md`) |
| Secrets / tokens | `YOUTUBE_TOKEN` renewed 2026-11-22 with `youtube.force-ssl` (caption upload). `ZERNIO_API_KEY`, `KAGGLE_USERNAME` and `KAGGLE_KEY` added 2026-12-09 |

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
            ┌──────────── scheduler (GitHub Actions; heartbeat.yml dispatches on time) ─────────────────┐
            │ preflight 01:45 │ nightly 02:00 │ publish every 30 min        │ weekly Sun 02:30       │  (all America/Toronto; every Claude call inside the owner's 02:00-10:00 window) │
            └────────┬──────────────────┬──────────────────┬────────────────────────┬────────────────┘
                     │                  │                  │                        │
              logins check     heal Failed rows,     schedule / flip Live,   research + stats +
                               then IDEA → BUILD     crosspost, stats --due  analyze + report
                                        │                  │                        │
              BUILD (format builder)    │                  │                        │
              toon: script (Claude) → voice + render on    │                        │
              Kaggle's T4, else the runner's CPU →         │                        │
              QA → repair → private YouTube preview        │                        │
                                        ▼                  ▼                        ▼
   ┌──────────────────────── Notion "Content Pipeline" DB = the ONLY state ──────────────────────────────┐
   │ Idea → Scripted → Rendered → Needs Approval → Scheduled → Live    (Rejected / Failed → healed)      │
   │ + "What Works" page (analyst guidance + scoreboard fed back into the script writer)                 │
   │ + JSON columns: Checkpoints, Levers (learn.py), Crosspost (social.py), Thumb Test (thumbtest.py)    │
   └─────────────────────────────────────────────────────────────────────────────────────────────────────┘

**Publish a Failed video anyway:** tick **Approve** on its Failed row. If its render is intact in the
`toon-<slug>` / `film-<slug>` release (video.mp4 + metadata.json, saved by every build since 2026-12-20), the next
*/30 publish run uploads and schedules it like any approved row; heal, requeue and the legacy sweep leave approved
rows alone. If it can't publish (no render in the release), Approve is unticked after the retries and you get a phone alert.
                     │                                   │                           │
     YouTube Data API: private upload →      Zernio: TikTok + Instagram     GitHub releases (public repo):
     publishAt at the next free slot →       Reels, 1 h after the video     film-<slug> renders, the
     public; Analytics API for stats         is public on YouTube           `crosspost` queue of vertical renders
                     ntfy.sh: the weekly metrics summary (yt-auto report) + an instant alert when a login/key breaks
```

The runners are ephemeral, so all state lives in Notion rows. Video files live only in the job dir
until they are uploaded to YouTube as **private**. Approving a row then just sets `publishAt`. Nothing is re-uploaded.
Vertical renders also go to the `crosspost` release until Zernio has posted them, and a film's render, script and
thumbnails go to its `film-<slug>` release (healing, compilations and thumbnail tests read them back).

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
  `report.py`: `report` (the weekly push); `social.py`: `crosspost`; `heal.py`: `preflight`.
  A file lock stops two runs from overlapping on one machine. On GitHub Actions each run has its own runner, so
  only the workflow's `concurrency` groups keep runs apart (nightly and publish are in different groups).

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
| `build(cfg, "long")` | Old slide explainer, 16:9, 6–9 min | `script.py` makes scenes, `render.py` (Pillow, Ayu dark) makes keyframes, `tts.py` (Kokoro) narrates, then captions, then `assemble.py` (ffmpeg xfade), plus `thumbnail.py`. Not used by the nightly; only `yt-auto make --format long` reaches it |
| `film.build_film` (**replaced by toons 2026-12-08**) | 2–3 min Remotion documentary, 16:9, plus a vertical Short cut from it (`cuts.py`) and monthly compilations | See §6 |
| `toon.build_toon` (**the live default format**) | 90 s vertical cartoon story Short (three.js sets in Remotion) | Claude writes the script, Chatterbox voices it, Claude Code directs the scenes from the `phreak` reference, Remotion renders on Kaggle's T4 (CPU fallback on the runner). Plan: `docs/toon-format.md`. Stage order + incremental persist: `toon._build_toon` |

### 3.4 QA: `agents.qa` → `qa.json`
- Python checks first (ffprobe: duration, resolution, audio present, loudness, word count).
- Then Claude vision looks at sampled frames (`prompts/qa_vision.md`).
- Verdict is `pass`, `warn` or `fail`. Only `fail` blocks. With `auto_approve: true`, pass/warn rows are approved automatically.

### 3.5 Publish: `youtube.py`, `pipeline.publish`
- After QA the video is uploaded right away as PRIVATE with title, description, tags, SRT captions and an optional thumbnail.
- `publish` gives approved rows the next free slot (`publish.slots`, Toronto time, `min_lead_hours`)
  with `videos.update publishAt`. Rejected rows stay private. Scheduled rows go to Live once their time has passed.
- Quota is 10k units/day, about 1,650 per video (upload plus schedule), so the hard max is about 5 videos/day.

### 3.5b Cross-posting: `social.py` (TikTok + Instagram Reels via Zernio)
- Every vertical render up to 3 min (film-cut Shorts, later toon Shorts) that passes QA is uploaded to the GitHub
  release `crosspost`, and the row's **Crosspost** column (JSON) gets its caption parts (`social.stash`, from `finish`
  and `_film_extras`).
- The publish cron runs `yt-auto crosspost`: Live rows 1 h to 7 days after their YouTube time go to TikTok + Instagram
  through Zernio (2 accounts free). Failures retry every 3 h, up to 8 tries, through Zernio's retry. Files are
  deleted once posted.
- Off until the `ZERNIO_API_KEY` secret exists. The channel is on YouTube, TikTok and Instagram only (Snapchat
  dropped 2026-12-09). Account setup and details: `docs/social.md`.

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
- The phone gets **one push a week**, `yt-auto report`, plus an **instant alert** whenever a login or key stops working
  (`yt-auto preflight`: daily at 10:15 UTC in full, every 6 h with `--quick`; user, 2026-12-10). The weekly report
  has one line per platform: YouTube (published, views, watch time, avg % viewed, subscribers), TikTok and Instagram
  (posts, views on this week's posts, followers and gains, via Zernio), then best video of 28 days, pipeline health (new / healed / still being
  fixed / ideas queued), what the experiments lead with, and the **format trial**: "N/25 <format> videos
  published (judge it at 25)" until a format has `report.trial_videos` (default 25) videos, then that
  format's median 72 h views and avg % viewed over its last 25. Don't switch formats on fewer.
- Everything else (done, failed, alerts, preflight, thumbnail results, doctor) is `notify.event` = run log only.

### 3.7 Self-healing: `heal.py`, `pipeline.heal_pass`, `doctor.yml` (retry until it publishes)
- `heal.diagnose` classifies a failure: transient, timeout, visual, audio, script, bug, unknown.
- **Transient** (network, 429/5xx, HF download, Claude overload): retried with backoff, then back to **Idea**
  every night (`requeue:N`, no limit). Never sent to the doctor.
- **Timeout**: **Failed** + `err:timeout`; next night resumes from the cached stages (every stage skips finished work).
- **QA fail**: same night, the format's repairer fixes it in place (`repairer_for(fmt, source)`: film →
  `film.repair_film` (script rewrite and/or scene repair, re-render), film-cut Short → `cuts.repair_short`
  (re-cut, then scene repair), compilation → `cuts.repair_compilation`), then QA again. Still failing →
  **Failed** + `qa:<kind>`.
- **Every night** (also non-build days) `heal_pass` retries Failed rows of current formats before new builds:
  oldest first, QA/timeout before bugs, `heal.per_night` rows, only while `heal.budget_min` lasts. After
  `heal.rebuild_after` failed repair nights it rebuilds the topic fresh with every QA failure as feedback.
  `heal.max_nights: 0` = never give up. Success tags the row `healed`.
- On CI the job dir is restored from release `film-<slug>` (script.json) plus the scene code `persist_film` committed.
- **Bug**: **Failed** + `err:bug` + `run:<id>`, nightly exits 1, `doctor.yml` opens a fix PR with a regression
  test (no push). Merging re-queues that run's rows; the heal pass also keeps retrying them.
- `preflight` checks all logins before the nightly runs.

### 3.8 LLM policy: `helper.py` (opencode free models, three roles)
- Only the Claude subscription costs money. There is no API key: everything runs headless `claude -p`.
- A free helper model (opencode `deepseek-v4.1-flash-free`) runs first for editor, research,
  analyze, compilation and retitle. Claude is the fallback. Script *writing* and vision QA always use Claude.
- **Usage-limit fallback (2026-12-13):** when Claude is exhausted — the org monthly limit (`429
  usage_limit_reached`) took the pipeline down on 2026-12-13 — every Claude JSON call site
  (`agents._claude`, `film._claude_json`, `script._call_claude`) retries via
  `helper.call_json(force=True)`: opencode's free models, in config order (`llm.fallback.models`
  after the helper model), regardless of the task list. Cloud-hosted on the runner: **no laptop,
  tunnel or extra keys involved** (an earlier FreeLLMAPI-server design was replaced by this for
  exactly that reason; `~/freellmapi` remains a local dev tool only). Tool/vision calls keep the
  original error, and the directors (toon/film Claude Code sessions) have no fallback — they
  degrade to the normal transient requeue. `preflight` checks the fallback catalogue
  (`fallback` check; skipped on job types that don't install opencode). Quality is lower —
  it's a bridge to the reset, not the default path.
- **Weekly budget governor (`claudebudget.py`, 2026-12-13):** every `claude -p` result's tokens are
  metered and persisted to `budget/usage.json` (committed by nightly on CI). Rolling-7d pipeline
  tokens vs `llm.budget.weekly_tokens` (default 12M): ≥70% halves director timeouts that night;
  ≥100% skips builds/heals (publish still runs). Scheduling concentrates every Claude call at
  02:00 Toronto (heartbeat is TZ-aware; native crons aligned), so all usage lands 02:00–10:00.
  The meter counts pipeline calls only — tune the cap from `budget/usage.json` + nightly logs.

### 3.9 Infra
- GitHub Actions on a public repo (free runners). Big assets (gameplay, voices, models) are in a
  release on the private `yt-auto-assets` repo, fetched by `deploy/ci/fetch_assets.sh`. Heavy setup steps run only for the nightly.
- `heartbeat.yml` is a self-re-dispatching runner that triggers tasks on time, because native cron fires hours late.
  It hands over to the next heartbeat at a :45 tick before its 350-min timeout (fixed 2026-12-10: until then every
  dispatched heartbeat timed out and only the late native cron restarted the chain). A `gate` job stops a second
  nightly on the same day.
- `deploy/systemd/*` has the same schedule as user timers (laptop alternative, not installed).
- Secrets: `CLAUDE_CODE_OAUTH_TOKEN`, `NOTION_JSON`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_TOKEN`,
  `NTFY_TOPIC`, `ASSETS_TOKEN`, `ZERNIO_API_KEY` (cross-posting), `KAGGLE_USERNAME` + `KAGGLE_KEY` (toon voice and
  render on Kaggle). The repo is public: run logs and run artifacts can be read by anyone, so nothing may print a
  secret or personal data.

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
| Render | `npx remotion render Film<Slug>` | `job/raw.mp4` |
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
goes back to the director for a repair + re-render, then the heal pass keeps going); a Claude script check for false or defamatory claims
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
fixes code bugs; the phone gets the weekly report, plus an instant alert if a login or key breaks.

**Free helper model first** (`llm.helper.tasks`): research, analyze, editors, retitles, compilation plan (validated, else
Claude). Script, director, repair, visual QA and the script check stay on Claude.

QA (`agents.qa_review`) knows films: 1920×1080, 100–240 s, 16 frames checked against `prompts/qa_film_vision.md`.
Branding: `tools/branding.py` renders the toon avatar and banner from `film/src/toons/brand/Brand.tsx` (CPU, `--gl=swangle`).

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
  learn.py      levers (Thompson) + live retitles   report.py    weekly metrics push
  social.py     TikTok/Instagram cross-posts (Zernio)
  film.py       documentary films (replaced)        cuts.py      film Shorts, compilations, releases
  seo.py        playlists + search terms            thumbs.py    film thumbnails (design + review)
  thumbtest.py  thumbnail A/B/C rotation            config.py    config.yaml + font lookup
  prompts/      writer/director/repair prompts per format, qa_*, research*, analyze, thumb_*
tools/          branding.py, kaggle/, make_ref.py + clean_voice.py + rvc/ (duo voice cloning, retired), clone/ (Chatterbox venv)
deploy/         ci/*.sh (assets, fonts, rvc), systemd/*.timer, install.sh
.github/workflows/  yt-auto.yml, heartbeat.yml, doctor.yml
docs/           ci-setup, youtube-setup, analytics, rvc-kaggle, privacy/terms (GitHub Pages)
```
