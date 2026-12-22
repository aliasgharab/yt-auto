"""The weekly phone push: a short metrics summary, and the ONLY ntfy message the pipeline sends.

  yt-auto report [--dry-run]     build the summary for the last 7 days and push it (print only with --dry-run)

Sources: YouTube channel totals + the Analytics API for the week (lags ~2 days), the Notion board for
what was published / built / healed, and learn.py for what the experiments are finding. Every part is
best effort: a missing source drops its line, never the push.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

from . import notify

log = logging.getLogger("yt_auto.report")


def _n(v) -> str:
    return "?" if v is None else f"{v:,.0f}"


def _created(r: dict) -> datetime | None:
    c = r.get("_created")
    if not c:
        return None
    try:
        return datetime.fromisoformat(str(c).replace("Z", "+00:00"))
    except ValueError:
        return None


def build(cfg: dict, nc, yt=None, now: datetime | None = None) -> tuple[str, str]:
    """(title, body) of the weekly summary."""
    from . import learn
    from .analytics import published_at
    now = now or datetime.now(timezone.utc)
    since = now - timedelta(days=7)
    rows = nc.query()
    lines = []

    ch = {}
    if yt is not None:
        try:
            ch = yt.channel_report((since - timedelta(days=2)).date(), (now - timedelta(days=2)).date())
        except Exception as e:  # noqa: BLE001
            log.warning("channel report unavailable: %s", e)
    pub = [r for r in rows if r.get("Status") in ("Scheduled", "Live") and published_at(r)]
    week = [r for r in pub if since <= published_at(r) <= now]
    # one line per platform (user, 2026-12-10: "metrics about each platform, concisely, weekly")
    views = ch.get("views")
    if views is None:   # Notion fallback: lifetime views of this week's uploads
        views = sum(float(r.get("Views") or 0) for r in week)
    yt_bits = [f"{len(week)} published", f"{_n(views)} views"]
    if ch.get("watch_min") is not None:
        yt_bits.append(f"{_n(ch['watch_min'])} min watched")
    if ch.get("avg_view_pct") is not None:
        yt_bits.append(f"{ch['avg_view_pct']:.0f}% viewed")
    if ch.get("subs") is not None:
        net = ch.get("subs_net")
        yt_bits.append(f"{_n(ch['subs'])} subs" + (f" ({net:+.0f})" if net is not None else ""))
    lines.append("YouTube: " + ", ".join(yt_bits))
    try:   # TikTok / Instagram (social.py, via Zernio)
        from . import social
        lines += social.week_lines(cfg, rows, now)
    except Exception as e:  # noqa: BLE001
        log.warning("crosspost summary unavailable: %s", e)
    recent = [r for r in pub if published_at(r) >= now - timedelta(days=28) and r.get("Views") is not None]
    if recent:
        best = max(recent, key=lambda r: float(r.get("Views") or 0))
        ret = f", {best['Avg View %']:.0f}% viewed" if best.get("Avg View %") is not None else ""
        lines.append(f"Best (28 d): {best.get('Title')} - {_n(best.get('Views'))} views{ret}")

    try:   # Modal GPU usage vs the estimate (written by the nightly: toon_modal.update_meter -> budget/modal.json)
        from . import toon_modal
        line = toon_modal.load_meter(toon_modal._meter_file()).get("status")
        if line:
            lines.append(line)
    except Exception as e:  # noqa: BLE001
        log.warning("modal meter unavailable: %s", e)

    made = [r for r in rows if (_created(r) or now - timedelta(days=30)) >= since]
    healed = sum(1 for r in rows if "healed" in (r.get("Alerts") or "") and (_created(r) or now) >= since - timedelta(days=21))
    fixing = sum(1 for r in rows if r.get("Status") == "Failed")
    ideas = sum(1 for r in rows if r.get("Status") == "Idea")
    lines.append(f"Pipeline: {len(made)} new rows, {healed} healed, {fixing} still being fixed, {ideas} ideas queued")

    fmt = cfg.get("default_format") or "short"
    trial = int((cfg.get("report") or {}).get("trial_videos", 25))
    mine = [r for r in pub if (r.get("Format") or "short") == fmt and r.get("Source") != "film-cut"]
    if len(mine) < trial:   # don't judge a format on noise: about 25 videos before deciding
        lines.append(f"Format trial: {len(mine)}/{trial} {fmt} videos published (judge it at {trial})")
    else:
        from .analytics import cp_views, median
        m72 = median(cp_views(r, "72h") for r in mine[-trial:])
        ret = median(r.get("Avg View %") for r in mine[-trial:])
        lines.append(f"Format {fmt}: {len(mine)} published, last {trial}: median 72 h views {_n(m72)}"
                     + (f", avg viewed {ret:.0f}%" if ret is not None else ""))
    leads = []
    for ln in learn.summary(cfg, rows, fmt)[:3]:
        lever, _, rest = ln.partition(": ")
        leads.append(f"{lever} -> {rest.split(',')[0]}")
    if leads:
        lines.append("Learning: " + "; ".join(leads))

    subs = f", {ch['subs_net']:+.0f} subs" if ch.get("subs_net") is not None else ""
    title = f"Weekly: {_n(views)} views{subs}, {len(week)} published"
    return title, "\n".join(lines)


def send_weekly(cfg: dict, nc, yt=None, dry_run: bool = False) -> str:
    title, body = build(cfg, nc, yt)
    print(f"{title}\n{body}")
    if not dry_run and not notify.send(title, body, tags=["bar_chart"]):
        # The weekly push is the owner's only window into a headless pipeline: a failed send
        # must turn the run red, not vanish behind `|| true`.
        raise RuntimeError("weekly report push failed (ntfy unreachable or NTFY_TOPIC unset)")
    return body


def register(sub) -> None:
    from .pipeline import _run, _youtube_ready
    p = sub.add_parser("report", help="weekly metrics summary -> phone (the only ntfy push)")
    p.add_argument("--dry-run", action="store_true", help="print it, do not push")
    p.set_defaults(func=_run("report", lambda a, c, nc: send_weekly(c, nc, _youtube_ready(), a.dry_run), locked=False))
