# yt-auto — Errata Stories, fully headless in the cloud

Automated faceless-video pipeline for the **Errata** YouTube channel: ideas in Notion → script →
voice → cartoon Short rendered with Remotion → QA → private YouTube upload → scheduled publish →
TikTok/Instagram cross-post → analytics, adaptive learning and self-healing. No laptop and no
human approval in the loop (`auto_approve: true`); the owner only reads the weekly ntfy report
and the occasional broken-login alert.

## How it runs (nothing to start)

Everything executes on **GitHub Actions** (public repo, free runners) — see
`.github/workflows/`:

| Workflow | Cadence (UTC) | What |
|---|---|---|
| `yt-auto` | `preflight` 10:15 daily · `nightly` 10:30 daily · `publish` every 30 min · `weekly` Sun 15:00 | builds/schedules/analytics |
| `heartbeat` | self-re-dispatching chain (~5 h) | dispatches the tasks above on time (native cron is unreliable) |
| `doctor` | on nightly failure/timeout | Claude Code diagnoses, opens a fix PR (human merges) |

Notion (“Content Pipeline”) is the only state; renders persist to GitHub releases
(`toon-<slug>`, `crosspost`) because runners are ephemeral. Secrets live in GitHub Actions
secrets — `docs/ci-setup.md` lists them and how to set/rotate each one.

Manual triggers (the headless equivalent of pressing buttons):

```bash
gh workflow run yt-auto.yml -f task=nightly            # build a toon now (count=1 to force past the daily gate)
gh workflow run yt-auto.yml -f task=publish            # schedule/flip approved rows now
gh workflow run heartbeat.yml                          # restart the scheduler chain if it ever dies
gh workflow disable yt-auto.yml heartbeat.yml doctor.yml   # pause everything
```

## Commands

```bash
uv sync                  # local dev environment (the cloud uses uv sync --frozen too)
uv run yt-auto make --format toon [--topic "..."]   # one local build -> out/<date>-<slug>-toon/
uv run yt-auto preflight                            # check every login/key; alerts at once if broken
uv run yt-auto nightly|publish|stats|research|analyze|report|crosspost
uv run pytest -q
```

Local runs are for development only — production is the Actions workflows above. One-off logins
(`yt-auto youtube-auth`) happen on a machine with a browser; afterwards everything refreshes
headlessly from the secrets.

## Docs

- `docs/ARCHITECTURE.md` — the whole system, current state, format contract, failure handling
- `docs/toon-format.md` — the live toon format: rules, measurements, Kaggle path
- `docs/ci-setup.md` · `docs/youtube-setup.md` · `docs/social.md` — cloud/secrets/cross-post setup
- `film/TOON.md` / `film/CLAUDE.md` — rules for the Remotion side, read by the director agent

Config: `config.yaml` (channel, formats, publish slots, heal budget, learning levers).
