"""Runtime orchestration around the Notion "Content Pipeline" board.

  yt-auto nightly [--count N]   build videos (default_format: film or short) from Idea rows -> QA -> private YouTube upload (preview) ->
                                Needs Approval, then publish (failed rows are healed first: see heal_pass)
  yt-auto publish               approved rows -> schedule the private upload for the next free peak slot
                                (videos.update, no re-upload); rejected -> stays private, row Rejected;
                                Scheduled rows whose time passed -> Live
  yt-auto stats                 refresh Views/Likes/retention for Scheduled + Live rows
  yt-auto research [--n 10]     researcher agent -> new Idea rows (deduped by title)
  yt-auto analyze               stats -> analyst agent -> rewrites the "What Works" page
  yt-auto ntfy-topic [--test]   print the phone-notification topic + how to subscribe

Status flow: Idea -> Scripted -> Rendered -> Needs Approval -> Scheduled -> Live   (or Rejected / Failed)

Preview: the render host can be an ephemeral CI runner, so the video can't wait on disk for approval.
After QA it is uploaded to YouTube as PRIVATE without publishAt (Video ID + YouTube URL set while the
row is still Needs Approval; preview it in YouTube Studio). Without YouTube configured the video stays
in the job dir (laptop) and, on GitHub Actions, is also copied to out/artifacts/ for the workflow to keep
as a 7-day run artifact (run URL in QA Notes). Approving a row that has no Video ID uploads the local
job video at publish time (laptop path).
"""

from __future__ import annotations

import contextlib
import fcntl
import json
import logging
import os
import re
import shutil
import sys
import traceback
from datetime import date, datetime, time as dtime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from . import notify

log = logging.getLogger("yt_auto.pipeline")

DEFAULTS = {"timezone": "America/Toronto", "slots": ["12:00", "19:00"], "min_lead_hours": 1,
            "auto_approve": False, "shorts_per_night": 2}


def pcfg(cfg: dict) -> dict:
    return {**DEFAULTS, **(cfg.get("publish") or {})}


# ---------------------------------------------------------------- infra: logging + lock

class _Tee:
    def __init__(self, *streams):
        self.streams = streams

    def write(self, s):
        for st in self.streams:
            st.write(s)
            st.flush()
        return len(s)

    def flush(self):
        for st in self.streams:
            st.flush()

    def isatty(self):
        return False


@contextlib.contextmanager
def run_log(cfg: dict, name: str):
    """Log (and tee stdout/stderr) to out/logs/<name>-<date>.log."""
    d = cfg["_root"] / cfg["output_dir"] / "logs"
    d.mkdir(parents=True, exist_ok=True)
    f = open(d / f"{name}-{date.today():%Y-%m-%d}.log", "a", buffering=1)
    root = logging.getLogger()
    h = logging.StreamHandler(f)
    h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
    root.addHandler(h)
    root.setLevel(logging.INFO)
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = _Tee(old_out, f), _Tee(old_err, f)
    try:
        yield
    finally:
        sys.stdout, sys.stderr = old_out, old_err
        root.removeHandler(h)
        f.close()


class Locked(RuntimeError):
    pass


@contextlib.contextmanager
def pipeline_lock(cfg: dict):
    """Exclusive non-blocking lock shared by nightly and publish so runs can't overlap."""
    p = cfg["_root"] / cfg["output_dir"] / ".pipeline.lock"
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "w") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise Locked(f"another yt-auto run holds {p}") from None
        f.write(str(datetime.now()))
        f.flush()
        try:
            yield
        finally:
            fcntl.flock(f, fcntl.LOCK_UN)


# ---------------------------------------------------------------- helpers

def _client():
    from .notion import Notion
    return Notion()


def _optional(modname: str):
    """Lazy-import a sibling module built on another branch; None (with a log line) if missing."""
    import importlib
    try:
        return importlib.import_module(f"yt_auto.{modname}")
    except ImportError as e:
        log.warning("yt_auto.%s not available (%s)", modname, e)
        return None


def _norm(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (title or "").lower()).strip()


def job_ref(cfg: dict, job: Path) -> str:
    job = Path(job).resolve()
    try:
        return str(job.relative_to(cfg["_root"].resolve()))
    except ValueError:
        return str(job)


def job_path(cfg: dict, ref: str) -> Path:
    p = Path(ref)
    return p if p.is_absolute() else cfg["_root"] / p


def _ensure_local_video(cfg: dict, row: dict) -> Path:
    """The row's job dir with video.mp4 on THIS runner: local file, else the film/toon release
    (persist_toon/persist_film upload the render there). The publish cron runs on a fresh runner,
    so a preview upload that failed at night must be rescuable from the release, not by hand."""
    job = job_path(cfg, row.get("Job") or "")
    if (job / "video.mp4").exists():
        return job
    fmt = (row.get("Format") or "").lower()
    if fmt in ("film", "toon") and row.get("Job"):
        try:
            import subprocess
            job.mkdir(parents=True, exist_ok=True)
            subprocess.run(["gh", "release", "download", f"{fmt}-{_film_slug(job)}", "-p", "video.mp4",
                            "-p", "script.json", "-p", "metadata.json", "-p", "thumbnail.jpg", "-D", str(job), "--clobber"],
                           cwd=cfg["_root"], check=True, capture_output=True, timeout=900)
        except Exception as e:  # noqa: BLE001 - caller raises the real FileNotFoundError below
            log.warning("could not download %s video from its release: %s", row.get("Title"), e)
    return job


def youtube_url(video_id: str, fmt: str | None) -> str:
    return f"https://youtube.com/shorts/{video_id}" if fmt in (None, "short", "toon") else f"https://youtu.be/{video_id}"


LABELS = {"short": "Short", "film": "Film", "long": "Video", "compilation": "Compilation", "toon": "Toon Short"}


def default_format(cfg: dict) -> str:
    return cfg.get("default_format") or "short"


def builder_for(fmt: str):
    """Format -> build function (the format contract in YT-AUTO-ARCHITECTURE.md section 4)."""
    if fmt == "film":
        from .film import build_film
        return build_film
    if fmt == "toon":
        from .toon import build_toon
        return build_toon
    if fmt == "compilation":
        from .cuts import build_compilation_from_topic
        return build_compilation_from_topic
    from . import build_short
    return build_short


def retired(cfg: dict, fmt: str) -> bool:
    """A Format whose builder is switched off (the duo Short: copyrighted characters). Film-cut Shorts are
    made inside the film build and never come through here."""
    from . import duo_enabled
    return fmt == "short" and not duo_enabled(cfg)


def per_night(cfg: dict) -> int:
    p = cfg.get("publish") or {}
    return int(p.get("videos_per_night") or p.get("shorts_per_night") or pcfg(cfg)["shorts_per_night"])


def studio_url(video_id: str) -> str:
    return f"https://studio.youtube.com/video/{video_id}/edit"


def ci_run_url() -> str | None:
    """Link to the current GitHub Actions run (None when not on Actions)."""
    e = os.environ
    if e.get("GITHUB_ACTIONS") == "true" and e.get("GITHUB_RUN_ID") and e.get("GITHUB_REPOSITORY"):
        return f"{e.get('GITHUB_SERVER_URL', 'https://github.com')}/{e['GITHUB_REPOSITORY']}/actions/runs/{e['GITHUB_RUN_ID']}"
    return None


def _youtube_ready():
    """The youtube module when it is importable and configured, else None."""
    yt = _optional("youtube")
    if yt is None:
        return None
    try:
        return yt if yt.is_configured() else None
    except Exception as e:
        log.warning("youtube.is_configured() failed: %s", e)
        return None


# ---------------------------------------------------------------- slot scheduling

def _as_dt(v, tz: ZoneInfo) -> datetime | None:
    if v is None:
        return None
    if isinstance(v, datetime):
        return v if v.tzinfo else v.replace(tzinfo=tz)
    if isinstance(v, date):
        return datetime.combine(v, dtime(0), tz)
    return None


def next_slot(now: datetime, slots: list[str], tz: str | ZoneInfo, taken, min_lead_hours: float = 1,
              horizon_days: int = 120) -> datetime:
    """Earliest local peak slot >= now + min_lead that no other video occupies (one video per slot)."""
    tz = ZoneInfo(tz) if isinstance(tz, str) else tz
    now = now.astimezone(tz)
    earliest = now + timedelta(hours=min_lead_hours)
    busy = {t.astimezone(tz).replace(second=0, microsecond=0) for t in taken if t}
    times = sorted(dtime(*map(int, s.split(":"))) for s in slots)
    for d in range(horizon_days):
        day = now.date() + timedelta(days=d)
        for t in times:
            cand = datetime.combine(day, t, tz)
            if cand >= earliest and cand not in busy:
                return cand
    raise RuntimeError(f"no free publish slot in the next {horizon_days} days")


# ---------------------------------------------------------------- publish

def _parent_publish_at(row: dict, rows: list[dict], tz: ZoneInfo) -> datetime | None:
    """When the film a Short was cut from goes public (its row's Title == the Short's Series)."""
    parent = (row.get("Series") or "").strip()
    for r in rows:
        if r is not row and (r.get("Title") or "").strip() == parent and r.get("Format") in ("film", None):
            return _as_dt(r.get("Publish At"), tz)
    return None


def _parent_gone(nc, row: dict) -> bool:
    """The Short's film was rejected or no longer exists on the board (a Failed film is being healed: wait)."""
    parent = (row.get("Series") or "").strip()
    try:
        films = [r for r in nc.query() if r is not row and r.get("_id") != row.get("_id")
                 and (r.get("Title") or "").strip() == parent and r.get("Format") in ("film", None)]
    except Exception as e:  # noqa: BLE001 - unknown: keep waiting
        log.warning("parent film lookup failed: %s", e)
        return False
    return not films or all(r.get("Status") == "Rejected" for r in films)


def publish(cfg: dict, nc, now: datetime | None = None) -> dict:
    from . import heal
    pc = pcfg(cfg)
    tz = ZoneInfo(pc["timezone"])
    now = now or datetime.now(tz)
    summary = {"rejected": 0, "scheduled": 0, "live": 0, "waiting": 0, "errors": 0}

    pending = nc.query("Needs Approval")
    rejected = [r for r in pending if r.get("Reject")]
    approved = [r for r in pending if r.get("Approve") and not r.get("Reject")]
    # Approve ticked on a FAILED row = "publish it anyway" (owner 2026-12-20): an intact render that failed QA on
    # minor issues goes out from its release (persist uploads video.mp4 + metadata.json there).
    approved += [r for r in nc.query("Failed") if r.get("Approve") and not r.get("Reject")]
    approved.sort(key=lambda r: r.get("Source") == "film-cut")   # films first, then the Shorts cut from them
    yt = _youtube_ready() if (approved or any(r.get("Video ID") for r in rejected)) else None

    for r in rejected:
        vid = r.get("Video ID")
        if vid:
            # never delete automatically: the private upload stays in Studio for the user to remove
            try:
                if yt is None:
                    raise RuntimeError("YouTube not configured")
                yt.keep_private(vid)
                log.info("rejected %r: video %s stays private on YouTube (delete it in Studio if unwanted)",
                         r.get("Title"), vid)
            except Exception as e:
                log.warning("rejected %r: could not confirm video %s is private: %s", r.get("Title"), vid, e)
        nc.update_row(r["_id"], {"Status": "Rejected"})   # Feedback left as the user wrote it
        log.info("rejected: %s", r.get("Title"))
        summary["rejected"] += 1

    scheduled = nc.query(["Scheduled", "Live"])
    if approved and yt is None:
        log.warning("YouTube upload not configured: leaving %d approved row(s) in Needs Approval", len(approved))
        summary["waiting"] = len(approved)
    elif approved:
        taken = [_as_dt(r.get("Publish At"), tz) for r in scheduled]
        for r in approved:
            title = r.get("Title")
            try:
                vid = r.get("Video ID")
                if not vid:   # laptop path / preview upload failed at night: upload the render now
                    job = _ensure_local_video(cfg, r)
                    if not r.get("Job") or not (job / "video.mp4").exists():
                        raise FileNotFoundError(
                            f"no YouTube preview upload and no rendered video on disk or in the "
                            f"{(r.get('Format') or '').lower()}- release ({job / 'video.mp4'})")
                    vid = yt.upload(job)
                    ids = {"Video ID": vid, "YouTube URL": youtube_url(vid, r.get("Format"))}   # now, or the next run uploads it twice
                    heal.retry(lambda: nc.update_row(r["_id"], ids), tries=4, base=5, what="record the upload")
                slots = (pc.get("slots_by_format") or {}).get((r.get("Format") or "short").lower()) or pc["slots"]
                start = now
                if r.get("Source") == "film-cut":   # a film's Short goes out after its film (it links to it)
                    parent_at = _parent_publish_at(r, [*scheduled, *pending], tz)
                    if parent_at is None and not _parent_gone(nc, r):
                        log.info("short %r waits for its film to be scheduled", title)
                        continue
                    if parent_at is not None:
                        start = max(now, parent_at + timedelta(hours=float(pc.get("short_after_film_hours", 12))) -
                                    timedelta(hours=pc["min_lead_hours"]))
                    else:   # film rejected or deleted: the Short goes out on its own
                        log.info("short %r: its film will not be published, scheduling it standalone", title)
                slot = next_slot(start, slots, tz, taken, pc["min_lead_hours"]) if slots else None
                yt.schedule(vid, slot)
                vals = {"Video ID": vid, "YouTube URL": youtube_url(vid, r.get("Format"))}
                if slot is None:   # no slots configured: public right away
                    vals.update({"Status": "Live", "Publish At": now})
                    summary["live"] += 1
                else:
                    taken.append(slot)
                    r["Publish At"] = slot   # so this pass's Shorts can follow their film
                    vals.update({"Status": "Scheduled", "Publish At": slot})
                    summary["scheduled"] += 1
                heal.retry(lambda: nc.update_row(r["_id"], vals), tries=4, base=5, what="record the schedule")   # YouTube already has it
                log.info("%s %r (%s) for %s", vals["Status"].lower(), title, vid, vals["Publish At"].isoformat())
            except Exception as e:
                log.error("publish failed for %r: %s", title, e)
                summary["errors"] += 1
                # Count it on the row (pub:n): a permanent failure must not retry silently every
                # 30 min forever. Alert once, and hand hopeless rows to the heal pass as Failed.
                n = _count(r, "pub") + 1
                vals = {"Alerts": _with_tag(r, f"pub:{n}", "pub:")}
                hopeless = "not found" in str(e).lower() or n >= 6
                if hopeless:   # Approve off too: an approved Failed row must not retry + alert every 30 min forever
                    vals.update({"Status": "Failed", "QA": "fail", "Approve": False,
                                 "Alerts": _with_tag({"Alerts": vals["Alerts"]}, "err:publish", "err:"),
                                 "QA Notes": (f"Publish kept failing ({n}x): {type(e).__name__}: {e}\n"
                                              "Handed to the heal pass: it rebuilds and re-uploads.")[:1900]})
                try:
                    nc.update_row(r["_id"], vals)
                except Exception as e2:  # noqa: BLE001
                    log.warning("could not record the publish failure count: %s", e2)
                if n == 3 or hopeless:
                    notify.alert("yt-auto: a video cannot publish", f"{title}: {e}"[:400], click=r.get("_url"))
                else:
                    notify.event("yt-auto: publish failed", f"{title}: {e}"[:400], click=r.get("_url"),
                                 tags=["warning"])

    for r in scheduled:
        at = _as_dt(r.get("Publish At"), tz)
        if r.get("Status") == "Scheduled" and at and at <= now:
            nc.update_row(r["_id"], {"Status": "Live"})
            log.info("live: %s", r.get("Title"))
            summary["live"] += 1
    log.info("publish: %s", summary)
    return summary


# ---------------------------------------------------------------- nightly

def _guidance(nc) -> str:
    try:
        return nc.read_page_text()
    except Exception as e:
        log.warning("could not read What Works page: %s", e)
        return ""


def _feedback(nc, limit: int = 10) -> list[str]:
    try:
        rows = nc.query("Rejected", newest_first=True)
    except Exception as e:
        log.warning("could not read rejection feedback: %s", e)
        return []
    return [f"{r.get('Title')}: {r['Feedback']}" for r in rows if (r.get("Feedback") or "").strip()][:limit]


def _qa(cfg: dict, job: Path) -> dict:
    agents = _optional("agents")
    if agents is None or not hasattr(agents, "qa_review"):
        return {"verdict": "warn", "notes": "QA agent unavailable; review manually."}
    res = agents.qa_review(cfg, job)
    v = res.get("verdict")
    return {"verdict": v if v in ("pass", "warn", "fail") else "warn", "notes": str(res.get("notes", ""))}


def preview(cfg: dict, job: Path) -> dict:
    """Make a passed render reviewable after this process exits. Returns
    {"video_id"?, "studio"?, "note"}: a private, unscheduled YouTube upload when possible; otherwise the
    file stays in the job dir and (on GitHub Actions) is copied to out/artifacts/ for the run artifact."""
    yt = _youtube_ready()
    err = None
    if yt is not None:
        try:
            vid = yt.upload(job)   # private, no publishAt; idempotent via job/upload.json
            return {"video_id": vid, "studio": studio_url(vid),
                    "note": f"Preview (private): {studio_url(vid)}"}
        except Exception as e:
            err = f"{type(e).__name__}: {e}"
            log.error("preview upload failed for %s: %s", job.name, err)
    run = ci_run_url()
    where = "YouTube not configured" if err is None else f"preview upload failed ({err[:300]})"
    if run:
        art = cfg["_root"] / cfg["output_dir"] / "artifacts"
        art.mkdir(parents=True, exist_ok=True)
        shutil.copy2(job / "video.mp4", art / f"{job.name}.mp4")
        if err is not None:
            # On CI the artifact copy is NOT a rescue (nobody downloads it, the publish runner has
            # no local file): fail the build instead, so the row goes back to Idea/heal and the next
            # night re-uploads -- instead of sticking in Needs Approval forever, log-only.
            raise RuntimeError(f"preview upload failed on CI (video kept as run artifact 'videos' "
                               f"for 7 days: {run}): {err[:300]}")
        return {"note": f"{where}: video kept 7 days as run artifact 'videos' -> {run}", "run": run}
    return {"note": f"{where}: video at {job / 'video.mp4'}"}


def _call_build(build, cfg, topic, job=None, **kw):
    """Pass only the keyword arguments `build` accepts (older/fake builders lack `past`)."""
    import inspect
    params = inspect.signature(build).parameters
    if not any(p.kind == p.VAR_KEYWORD for p in params.values()):
        kw = {k: v for k, v in kw.items() if k in params}
    return build(cfg, topic, job, **kw)


def _tags(row: dict) -> list[str]:
    return [t.strip() for t in (row.get("Alerts") or "").split(",") if t.strip()]


def _with_tag(row: dict, tag: str, drop_prefix: str | None = None) -> str:
    keep = [t for t in _tags(row) if not (drop_prefix and t.startswith(drop_prefix))]
    return ", ".join(dict.fromkeys([*keep, tag]))


def _count(row: dict, name: str) -> int:
    return max((int(t.split(":")[1]) for t in _tags(row) if re.fullmatch(rf"{name}:\d+", t)), default=0)


def _requeues(row: dict) -> int:
    return _count(row, "requeue")


def _time_left(deadline: float | None) -> bool:
    import time as _time
    return deadline is None or _time.time() < deadline


def repairer_for(fmt: str, source: str | None = None):
    """Format -> repair(cfg, job, qa_notes) -> job dir: fix a QA-failed render in place and re-render it
    (None: the format has no targeted repair, so healing rebuilds it from the topic with the QA notes as
    feedback). A new format plugs in here, next to builder_for."""
    if source == "film-cut":
        from .cuts import repair_short
        return repair_short
    if fmt == "film":
        from .film import repair_film
        return repair_film
    if fmt == "toon":
        from .toon import repair_toon
        return repair_toon
    if fmt == "compilation":
        from .cuts import repair_compilation
        return repair_compilation
    return None


def produce(cfg: dict, nc, row: dict, guidance: str, feedback: list[str], build=None,
            past: list[str] | None = None, recent: list[dict] | None = None, sleep=None,
            levers: dict | None = None, deadline: float | None = None, job: Path | None = None) -> dict:
    """Build one video for `row`: Scripted -> Rendered -> QA (+ repair) -> (private preview upload) ->
    Needs Approval | Failed. `levers`: learn.py's experiment picks (instructions go into the guidance and
    the builder gets them as `levers=`). `job`: resume an earlier, partly built job dir.
    Transient errors are retried and, if they persist, the row goes back to Idea for the next night.
    Everything else ends Failed with what went wrong; the nightly heal pass picks it up again (heal.py).
    Returns the row with "Status" and, on a build exception, "_error": transient | timeout | bug."""
    import time as _time

    from . import heal, learn
    from .analytics import hook_pattern, script_text
    fmt = (row.get("Format") or default_format(cfg)).strip().lower()
    label = LABELS.get(fmt, "Video")
    if build is None and retired(cfg, fmt):
        from . import DUO_RETIRED
        vals = {"Status": "Rejected", "QA Notes": f"Not built: {DUO_RETIRED}"[:1900]}
        nc.update_row(row["_id"], vals)
        log.info("%r: format %s is retired, row closed", row.get("Title"), fmt)
        return {**row, **vals}
    if build is None:
        build = builder_for(fmt)
    topic = (row.get("Topic") or "").strip() or None
    if not topic and row.get("Source") != "auto":   # auto rows: let the script writer pick the topic
        topic = (row.get("Title") or "").strip() or None
    if topic and (row.get("Idea Notes") or "").strip():
        topic = f"{topic} (angle: {row['Idea Notes'].strip()})"
    rid = row["_id"]
    picks = dict(levers or {})
    if picks:
        guidance = "\n\n".join(x for x in (guidance, learn.instructions(cfg, fmt, picks)) if x)

    made = {"job": job} if job else {}

    def on_script(sc, job):
        made["job"] = job
        vals = {"Status": "Scripted", "Title": sc["title"], "Job": job_ref(cfg, job), "Format": fmt}
        if picks:
            vals[learn.COLUMN] = learn.dump({**learn.parse(row), "picks": picks, "title": sc["title"]})
        if sc.get("lines") and fmt in ("film", "toon"):
            vals.update({"Hook": sc["lines"][0].get("text", ""), "Script": script_text(sc)[:1900]})
        elif sc.get("lines"):
            duo = cfg.get("duo") or {}
            hook = sc["lines"][0].get("text", "")
            vals.update({"Hook": hook, "Script": script_text(sc)[:1900],
                         "Hook Pattern": hook_pattern(hook, tuple(x for x in (duo.get("asker"), duo.get("explainer")) if x))})
        nc.update_row(rid, vals)

    tries = int(heal.hcfg(cfg)["build_tries"])
    try:
        job = heal.retry(lambda: _call_build(build, cfg, topic, made.get("job"), guidance=guidance, feedback=feedback,
                                             on_script=on_script, past=past, recent=recent, levers=picks),
                         tries=tries, base=30, sleep=sleep or _time.sleep, what=f"build {topic or 'auto topic'}",
                         deadline=deadline)
        return finish(cfg, nc, row, job, fmt, deadline=deadline)
    except Exception as e:
        if getattr(e, "reject_reason", None):   # toon story rules: the idea itself can't be a toon (toon.StoryRejected)
            return _story_rejected(nc, row, e.reject_reason, label)
        return _build_failed(cfg, nc, row, e, label, topic, made.get("job"))


def _story_rejected(nc, row: dict, reason: str, label: str) -> dict:
    """Close the row: the story check found the topic breaks the format's story rules (a tragedy, an outage with no
    hero, no person/trick/twist). Never retried, never published."""
    vals = {"Status": "Rejected", "QA": "fail", "QA Notes": f"Rejected by the story check: {reason}"[:1900]}
    try:
        nc.update_row(row["_id"], vals)
    except Exception as e:  # noqa: BLE001
        log.error("could not close the rejected row: %s", e)
    log.info("%r: %s rejected by the story check: %s", row.get("Title"), label, reason)
    notify.event(f"{label} idea rejected", f"{row.get('Title') or row.get('Topic') or 'idea'}: {reason}"[:400])
    return {**row, **vals}


def _qa_force(cfg: dict, job: Path) -> dict:
    import inspect
    agents = _optional("agents")
    if agents is not None and "force" in inspect.signature(agents.qa_review).parameters:
        res = agents.qa_review(cfg, job, force=True)
        v = res.get("verdict")
        return {"verdict": v if v in ("pass", "warn", "fail") else "warn", "notes": str(res.get("notes", ""))}
    return _qa(cfg, job)


def _fill_film_url(nc, row: dict, job: Path) -> None:
    """A healed film-cut Short: put its film's link into the description (cuts.finish_short)."""
    mp = job / "metadata.json"
    if "{FILM_URL}" not in mp.read_text():
        return
    from .cuts import finish_short
    url = None
    try:
        parent = (row.get("Series") or "").strip()
        url = next((r.get("YouTube URL") for r in nc.query(["Scheduled", "Live", "Needs Approval"])
                    if (r.get("Title") or "").strip() == parent and r.get("YouTube URL")), None)
    except Exception as e:  # noqa: BLE001
        log.warning("film link lookup failed: %s", e)
    finish_short(job, url)


def finish(cfg: dict, nc, row: dict, job: Path, fmt: str, deadline: float | None = None) -> dict:
    """A built job -> Rendered -> QA; a QA fail gets targeted repairs (time allowing); then preview
    upload + Needs Approval (auto-approved when configured), or Failed with the QA notes for healing."""
    from . import heal
    rid = row["_id"]
    label = LABELS.get(fmt, "Video")
    meta = json.loads((job / "metadata.json").read_text())
    nc.update_row(rid, {"Status": "Rendered", "Job": job_ref(cfg, job), "Duration (s)": meta.get("duration_s")})
    qa = _qa(cfg, job)
    repair = repairer_for(fmt, row.get("Source"))
    left = int(heal.hcfg(cfg)["repairs_per_night"])
    while qa["verdict"] == "fail" and repair is not None and left > 0 and _time_left(deadline) and not heal.gave_up_tonight(job):
        left -= 1
        kind = heal.diagnose(qa_notes=qa["notes"])
        if kind == "unseen":   # nothing known to be wrong: hold the video, heal_one checks it again next night
            break
        notify.event(f"{label} failed QA ({kind}), repairing", heal.fail_lines(qa["notes"])[:400])
        job = Path(repair(cfg, job, qa["notes"]) or job)
        meta = json.loads((job / "metadata.json").read_text())
        # a toon was just judged by its own build: a second look at the same video, with Claude at its limit, only
        # warns and would publish the fail (_qa still reviews a video newer than its qa.json)
        qa = _qa(cfg, job) if fmt == "toon" else _qa_force(cfg, job)
    if row.get("Source") == "film-cut":
        _fill_film_url(nc, row, job)
        meta = json.loads((job / "metadata.json").read_text())
    ok = qa["verdict"] != "fail"
    vals = {"QA": qa["verdict"], "QA Notes": qa["notes"], "Status": "Needs Approval" if ok else "Failed",
            "Job": job_ref(cfg, job), "Duration (s)": meta.get("duration_s")}
    if meta.get("title") and row.get("Source") != "film-cut":
        vals["Title"] = meta["title"]   # the final title (film: minutes from the real duration)
    pv = {}
    if ok:
        pv = preview(cfg, job)
        vals["QA Notes"] = f"{qa['notes']}\n\n{pv['note']}".strip()
        vals.update(_stash(cfg, nc, job))   # vertical render -> queued for TikTok/Instagram (social.py)
        if pv.get("video_id"):
            vals["Video ID"] = pv["video_id"]
            vals["YouTube URL"] = youtube_url(pv["video_id"], fmt)
            try:  # record the upload NOW: if the final write below dies, the id is not lost with the runner
                nc.update_row(rid, {"Video ID": pv["video_id"], "YouTube URL": vals["YouTube URL"]})
            except Exception as e:  # noqa: BLE001 - the final write retries it anyway
                log.warning("could not record the preview Video ID early: %s", e)
        if _count(row, "heal"):
            vals["Alerts"] = _with_tag(row, "healed", "qa:")
    else:
        vals["Alerts"] = _with_tag(row, f"qa:{heal.diagnose(qa_notes=qa['notes'])}", "qa:")
    if ok and pcfg(cfg)["auto_approve"]:   # pass or warn; only a QA fail still blocks a video
        vals["Approve"] = True
    nc.update_row(rid, vals)
    title = meta.get("title", row.get("Title"))
    if ok:
        notify.event(f"New {label} done", f"{title} - {meta.get('duration_s')}s, QA {qa['verdict']}"
                     + (", auto-approved" if vals.get("Approve") else ", waiting for Approve in Notion"))
    elif heal.diagnose(qa_notes=qa["notes"]) == "unseen":
        notify.event(f"{label} is waiting for its visual check (tried again next night)", f"{title}: {qa['notes']}"[:400])
    else:
        notify.event(f"{label} failed QA, the nightly heal pass will fix it", f"{title}: {qa['notes']}"[:400])
    log.info("%s -> %s (QA %s)", title, vals["Status"], qa["verdict"])
    if ok and fmt == "film" and row.get("Source") != "film-cut":
        _film_extras(cfg, nc, job, title, vals, pv)
    return {**row, **vals}


def _build_failed(cfg: dict, nc, row: dict, e: Exception, label: str, topic, job: Path | None) -> dict:
    from . import heal
    tb = traceback.format_exc()
    log.error("build failed for %r:\n%s", topic, tb)
    kind = heal.diagnose(e)
    run = os.environ.get("GITHUB_RUN_ID")
    base = {"Job": job_ref(cfg, job)} if job else {}
    n_req = _requeues(row) + 1
    if kind == "transient" and (job or n_req > int(heal.hcfg(cfg)["max_requeues"])):
        # A transient failure AFTER the script exists resumes from the cached stages (heal pass, _restore_job),
        # not as a fresh Idea: back to Idea used to rewrite the script, re-voice it and orphan the old release
        # every night (one row was requeued 6 times with 3 different slugs, 2026-12-13..16). Too many
        # requeues without a job also go to the heal pass, where heal.max_nights bounds them.
        kind = "timeout"
        row = {**row, "Alerts": _with_tag(row, f"requeue:{n_req}", "requeue:")}
    if kind == "transient":   # never a code bug: same work again next night (heal.max_requeues times)
        vals = {**base, "Status": "Idea", "Alerts": _with_tag(row, f"requeue:{n_req}", "requeue:"),
                "QA Notes": f"Transient failure #{n_req}, back to Idea for the next night: {type(e).__name__}: {e}"[:1900]}
    elif kind == "timeout":   # every stage is cached: the heal pass resumes where it stopped
        vals = {**base, "Status": "Failed", "QA": "fail", "Alerts": _with_tag(row, "err:timeout", "err:"),
                "QA Notes": f"Timed out (resumes next night from the finished stages): {type(e).__name__}: {e}"[:1900]}
    else:
        tags = _with_tag(row, "err:bug", "err:")
        if run:
            tags = _with_tag({"Alerts": tags}, f"run:{run}")
        vals = {**base, "Status": "Failed", "QA": "fail", "Alerts": tags,
                "QA Notes": f"{type(e).__name__}: {e}\n\n{tb[-1500:]}"}
    try:
        nc.update_row(row["_id"], vals)
    except Exception as e2:
        # The row keeps its old status (e.g. Scripted): only a human can unstick it now -- say so.
        log.error("could not update the failed row: %s", e2)
        notify.alert("yt-auto: a row is stuck", f"{topic or row.get('Title')}: build failed ({kind}) and the "
                     f"Notion update failed too ({e2}); the row needs a look in Notion.", click=row.get("_url"))
    notify.event(f"{label} build failed ({kind})", f"{topic or 'auto topic'}: {e}"[:400])
    return {**row, **vals, "_error": kind}


# ---------------------------------------------------------------- healing (retry until it publishes)

def _last_kind(row: dict) -> str:
    """The MOST RECENT err:/qa: tag wins: _with_tag appends the new one last, and the families are
    only dropped within themselves -- scanning forward would classify a timeout->QA-fail row as
    `timeout` forever (resume-rebuild loop, never the targeted repair)."""
    from . import heal
    for t in reversed(_tags(row)):
        if t.startswith(("err:", "qa:")):
            return t.split(":", 1)[1]
    return heal.diagnose(qa_notes=row.get("QA Notes") or "")


def _healable(cfg: dict, row: dict) -> bool:
    """Rows of the formats this channel still makes (legacy formats are closed by
    _close_legacy_failed). A blank Format means the current default (produce/heal_one already
    fall back to it): a row whose script stage died before on_script set Format must still heal."""
    fmt = (row.get("Format") or default_format(cfg)).strip().lower()
    return fmt in (default_format(cfg), "toon") and row.get("Source") != "film-cut"


def _film_slug(job: Path) -> str:
    return re.sub(r"^\d{8}-|-(film|toon)$", "", job.name)


def _restore_job(cfg: dict, row: dict) -> Path | None:
    """The row's job dir with its script.json: on disk, or (ephemeral CI runner) from the film's release."""
    if not row.get("Job"):
        return None
    job = job_path(cfg, row["Job"])
    if (job / "script.json").exists() or row.get("Source") == "film-cut":
        return job
    fmt = row.get("Format") or ""
    if fmt not in ("film", "toon"):
        return None
    try:
        job.mkdir(parents=True, exist_ok=True)
        import subprocess
        subprocess.run(["gh", "release", "download", f"{fmt}-{_film_slug(job)}", "-p", "script.json", "-D", str(job),
                        "--clobber"], cwd=cfg["_root"], check=True, capture_output=True, timeout=600)
        if not (job / "script.json").exists():
            return None
        # The voice wav + narration spec + timings ride the release too (persist_toon copies them
        # into the job dir): without them stage_voice's cache never hits on a fresh runner and
        # every heal night re-voices from scratch. Old releases lack them: each is best effort.
        from .film import film_root
        slug = _film_slug(job)
        extras = {"voice.wav": film_root(cfg) / "public/voice" / f"{slug}.wav",
                  "narration.json": film_root(cfg) / "narration" / f"{slug}.json",
                  "voice-timings.json": film_root(cfg) / "public/voice" / f"{slug}.json",
                  "voice-words.json": film_root(cfg) / "public/voice" / f"{slug}.words.json"}
        for name, dest in extras.items():
            try:
                subprocess.run(["gh", "release", "download", f"{fmt}-{slug}", "-p", name,
                                "-D", str(job), "--clobber"], cwd=cfg["_root"], check=True,
                               capture_output=True, timeout=600)
                if (job / name).exists():
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(job / name, dest)
            except Exception as e:  # noqa: BLE001 - re-voicing is the fallback, not a restore failure
                log.info("no %s in the %s release (will re-voice): %s", name, fmt, e)
        if fmt == "toon":
            _restore_render(cfg, job, f"{fmt}-{slug}")
        return job
    except Exception as e:  # noqa: BLE001 - no release yet: rebuild from the topic instead
        log.info("could not restore %s: %s", job, e)
        return None


def _restore_render(cfg: dict, job: Path, tag: str) -> None:
    """The finished video with its metadata and QA verdict, all three or none, so a repair that gives up on a fresh
    runner still has them to fall back on (toon.repair_toon). Releases before 2026-12-22 have no qa.json: none."""
    import subprocess
    names = ("video.mp4", "metadata.json", "qa.json")
    try:
        for n in reversed(names):                          # small files first: an old release fails before the 60 MB
            subprocess.run(["gh", "release", "download", tag, "-p", n, "-D", str(job), "--clobber"], cwd=cfg["_root"],
                           check=True, capture_output=True, timeout=600)
        (job / "qa.json").touch()                          # qa.json only counts when it is newer than the video
        for n in ("job.json", "thumbnail.jpg", "thumbnail_b.jpg", "thumbnail_c.jpg"):      # best effort: QA + upload use them
            subprocess.run(["gh", "release", "download", tag, "-p", n, "-D", str(job), "--clobber"], cwd=cfg["_root"],
                           check=False, capture_output=True, timeout=600)
    except Exception as e:  # noqa: BLE001 - best effort: the build renders anyway
        log.info("no reviewed render in %s to fall back on: %s", tag, e)
        for n in names:
            (job / n).unlink(missing_ok=True)


def _release_files(cfg: dict, tag: str) -> set[str] | None:
    """Names of the files in a release; empty when there is no such release, None when GitHub could not say."""
    import subprocess
    try:
        r = subprocess.run(["gh", "release", "view", tag, "--json", "assets", "-q", ".assets[].name"], cwd=cfg["_root"],
                           capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.SubprocessError):
        return None
    if r.returncode != 0:
        return set() if "release not found" in (r.stderr or "").lower() else None
    return set(r.stdout.split())


def _held_video(cfg: dict, row: dict, job: Path | None) -> str:
    """A qa:unseen row's finished video: "ready" to check, "wait" (a download failed but the release has the file, or
    GitHub could not say) or "gone" (really not there: rebuild). A failed download must never cost the held video."""
    from .film import film_root
    if not row.get("Job"):
        return "gone"
    where = job_path(cfg, row["Job"])
    slug = _film_slug(where)
    must = {"script.json": where / "script.json", "video.mp4": where / "video.mp4", "metadata.json": where / "metadata.json",
            "voice-timings.json": film_root(cfg) / "public/voice" / f"{slug}.json"}
    missing = {n for n, p in must.items() if job is None or not p.exists()}
    missing |= {n for n in ("job.json", "thumbnail.jpg") if not (where / n).exists()}
    if not missing:
        return "ready"
    have = _release_files(cfg, f"toon-{slug}")
    if have is None or missing & have:
        log.warning("%s: held video not fully restored (%s), trying again next night", where.name, ", ".join(sorted(missing)))
        return "wait"
    return "gone" if missing & set(must) else "ready"


def _save_verdict(cfg: dict, job: Path) -> None:
    """CI only: the release gets the new qa.json, or a later night would restore the old "not seen yet" one."""
    import subprocess
    from .cuts import _on_ci
    if not _on_ci():
        return
    try:
        subprocess.run(["gh", "release", "upload", f"toon-{_film_slug(job)}", str(job / "qa.json"), "--clobber"],
                       cwd=cfg["_root"], check=True, capture_output=True, timeout=600)
    except Exception as e:  # noqa: BLE001 - _row_verdict_wins covers a verdict that never got there
        log.warning("could not save the QA verdict of %s to its release: %s", job.name, e)


def _row_verdict_wins(row: dict, job: Path) -> None:
    """Before a repair: the row's QA fail is the newest verdict on this video. If the restored qa.json says anything but
    a real fail, a repair that gives up would fall back on it and forget the fail."""
    from . import heal
    qa = Path(job) / "qa.json"
    try:
        old = json.loads(qa.read_text())
    except (OSError, ValueError):
        return
    if old.get("verdict") != "fail" or heal.diagnose(qa_notes=old.get("notes") or "") == "unseen":
        stat = qa.stat()
        qa.write_text(json.dumps({"verdict": "fail", "notes": row.get("QA Notes") or "[fail] failed QA on an earlier night"}))
        os.utime(qa, ns=(stat.st_atime_ns, stat.st_mtime_ns))      # a stale review stays stale


def _recheck(cfg: dict, nc, row: dict, job: Path, fmt: str, deadline: float | None) -> dict:
    """The full QA again on a finished video, then finish(): publish, repair (time allowing) or wait on."""
    from . import heal
    from .toon import timing_files
    if not (job / "job.json").exists():     # without it QA takes the toon for a duo Short, which only warns
        (job / "job.json").write_text(json.dumps({"format": "toon", "style": "toon"}))
    timing_files(cfg, job)
    qa = _qa_force(cfg, job)     # writes the new verdict; finish() reads it
    if heal.diagnose(qa_notes=qa["notes"]) != "unseen":
        _save_verdict(cfg, job)
    return finish(cfg, nc, row, job, fmt, deadline=deadline)


def recheck_pass(cfg: dict, nc, limit: int = 3) -> set[str]:
    """Start of the night: finished videos that only need a check (qa:unseen) get it before the new build, which would
    leave no time for it. Minutes each and never a repair or a build (deadline 0): a video that fails becomes a normal
    Failed row. Returns the row ids checked."""
    done: set[str] = set()
    try:
        rows = [r for r in nc.query("Failed") if _healable(cfg, r) and _last_kind(r) == "unseen" and not r.get("Approve")]
    except Exception as e:  # noqa: BLE001
        log.warning("recheck pass skipped: %s", e)
        return done
    rows.sort(key=lambda r: (_count(r, "wait"), str(r.get("_created") or "")))
    for r in rows[:limit]:
        try:
            job = _restore_job(cfg, r)
            if _held_video(cfg, r, job) != "ready":
                continue                                # the heal pass decides: wait or rebuild
            done.add(r["_id"])
            fmt = (r.get("Format") or default_format(cfg)).lower()
            try:
                res = _recheck(cfg, nc, r, job, fmt, deadline=0)
            except Exception as e:  # noqa: BLE001 - e.g. the upload hit its quota: never leave the row in Rendered
                _build_failed(cfg, nc, r, e, LABELS.get(fmt, "Video"), r.get("Title"), job)
                continue
            if res.get("Status") == "Failed" and _last_kind(res) == "unseen":
                _still_waiting(nc, res, _count(r, "heal"))
            log.info("recheck %r -> %s", r.get("Title"), res.get("Status"))
        except Exception as e:  # noqa: BLE001 - never costs the night its new build
            log.warning("recheck of %r failed: %s", r.get("Title"), e)
    return done


def heal_one(cfg: dict, nc, row: dict, attempt: int, guidance: str, feedback: list[str],
             past=None, recent=None, deadline: float | None = None) -> dict:
    """One healing attempt for a Failed row. Strategy by what went wrong (heal.diagnose):
      unseen -> the finished video only gets its missing visual check (then publish, repair or wait on)
      transient/timeout/bug -> resume the build from its cached stages (a doctor fix may have landed)
      visual/audio/script    -> the format's repairer fixes the render in place, then QA again
      after `rebuild_after` failed nights, or no job/repairer -> a fresh build of the same topic,
                                with every QA failure so far as feedback"""
    from . import heal
    fmt = (row.get("Format") or default_format(cfg)).lower()
    kind = _last_kind(row)
    hc = heal.hcfg(cfg)
    job = _restore_job(cfg, row)
    repair = repairer_for(fmt, row.get("Source"))
    log.info("heal %r (attempt %d, %s): %s", row.get("Title"), attempt, kind, "repair" if job and repair else "rebuild")
    unseen = kind == "unseen"
    if unseen:
        state = _held_video(cfg, row, job)
        if state == "wait":
            return {**row, "Status": "Failed"}      # heal_pass counts it as one more waiting night
        if state == "ready":
            try:
                return _recheck(cfg, nc, row, job, fmt, deadline)
            except Exception as e:  # noqa: BLE001
                return _build_failed(cfg, nc, row, e, LABELS.get(fmt, "Video"), row.get("Title"), job)
        kind = "timeout"                     # the finished video is gone: rebuild it from the cached stages
    if job is not None and kind in ("transient", "timeout", "bug") and row.get("Source") != "film-cut":
        return produce(cfg, nc, row, guidance, feedback, past=past, recent=recent, deadline=deadline, job=job,
                       levers=(learn_picks(row)))
    if repair is not None and job is not None and (attempt <= hc["rebuild_after"] or row.get("Source") == "film-cut"):
        try:
            if fmt == "toon":
                _row_verdict_wins(row, job)
            job = Path(repair(cfg, job, row.get("QA Notes") or "") or job)
            return finish(cfg, nc, row, job, fmt, deadline=deadline)
        except Exception as e:  # noqa: BLE001
            return _build_failed(cfg, nc, row, e, LABELS.get(fmt, "Video"), row.get("Title"), job)
    fails = heal.fail_lines(row.get("QA Notes") or "") or (row.get("QA Notes") or "")[:800]
    fb = [*feedback, f"AN EARLIER ATTEMPT AT THIS TOPIC FAILED QA. Avoid every one of these problems:\n{fails}"]
    if unseen:   # nothing was wrong with the story
        fb = feedback
    fresh = {k: v for k, v in row.items() if k != "Job"}
    return produce(cfg, nc, fresh, guidance, fb, past=past, recent=recent, deadline=deadline, levers=learn_picks(row))


def learn_picks(row: dict) -> dict:
    from . import learn
    return learn.parse(row).get("picks") or {}


def _sweep_orphans(cfg: dict, nc, now: datetime | None = None) -> int:
    """Rows a killed nightly left in Scripted/Rendered (the job cap fired mid-build): nothing ever
    picks those statuses up again, so fail them as err:timeout and let the heal pass resume/rebuild
    this same night. Swept when the Job ref predates today (Toronto) or the row is over 3 h old --
    this runs before tonight's builds, so stale = leftover; a just-started manual local build
    (same-day, minutes old) is left alone."""
    tz = ZoneInfo(pcfg(cfg).get("timezone") or "America/Toronto")
    now = (now or datetime.now(tz)).astimezone(tz)
    today = now.strftime("%Y%m%d")
    n = 0
    try:
        rows = nc.query(["Scripted", "Rendered"])
    except Exception as e:  # noqa: BLE001
        log.warning("orphan sweep skipped: %s", e)
        return 0
    for r in rows:
        ref = (r.get("Job") or "")
        m = re.match(r".*?(\d{8})-", ref)
        day = m.group(1) if m else str(r.get("_created") or "")[:10].replace("-", "")
        # Orphan if from before today, OR simply older than 3 h: this sweep runs at nightly START,
        # before any of tonight's builds, so anything already Scripted/Rendered and stale is a
        # killed run's leftover -- the date-only rule left same-day kills stranded an extra night.
        old = False
        try:
            created = datetime.fromisoformat(str(r.get("_created") or "").replace("Z", "+00:00"))
            old = (now - created.astimezone(tz)).total_seconds() > 3 * 3600
        except (ValueError, TypeError):
            pass
        if not old and (not day or day == today):
            continue
        vals = {"Status": "Failed", "QA": "fail",
                "Alerts": _with_tag(r, "err:timeout", "err:"),
                "QA Notes": (f"Orphaned by a killed nightly (stuck in {r.get('Status')} since {day}): "
                             "swept to Failed so the heal pass resumes it.")[:1900]}
        try:
            nc.update_row(r["_id"], vals)
            n += 1
            log.info("orphan sweep: %r -> Failed (err:timeout)", r.get("Title"))
        except Exception as e:  # noqa: BLE001 - one bad row must not stop the sweep
            log.warning("orphan sweep could not fail %r: %s", r.get("Title"), e)
    return n


def _close_legacy_failed(cfg: dict, nc) -> int:
    """Failed rows whose format the channel no longer makes (retired duo `short`, pre-switch
    `film`/`long`): heal_pass skips them forever, so they sat in Failed inflating the weekly
    report. Close them as Rejected with the reason -- a human can resurrect a row by changing
    its Format back, nothing is deleted."""
    n = 0
    try:
        rows = nc.query("Failed")
    except Exception as e:  # noqa: BLE001
        log.warning("legacy-failed sweep skipped: %s", e)
        return 0
    for r in rows:
        if _healable(cfg, r) or r.get("Approve"):   # approved: publish picks it up, don't close it
            continue
        fmt = (r.get("Format") or "").strip().lower()
        vals = {"Status": "Rejected",
                "QA Notes": (f"Closed by the nightly legacy sweep: format {fmt or '(blank)'} is no longer made "
                             f"(channel switched to {default_format(cfg)}; duo Shorts retired 2026-12-07). "
                             "Set Format back to a live format to resurrect this row.")[:1900]}
        try:
            nc.update_row(r["_id"], vals)
            n += 1
            log.info("legacy sweep: %r (format %s) -> Rejected", r.get("Title"), fmt)
        except Exception as e:  # noqa: BLE001
            log.warning("legacy sweep could not close %r: %s", r.get("Title"), e)
    return n


def heal_pass(cfg: dict, nc, guidance: str, feedback: list[str], past=None, recent=None,
              deadline: float | None = None, exclude: set[str] | None = None) -> list[dict]:
    """Retry Failed rows until they publish: oldest first, up to heal.per_night, while time is left.
    QA/timeout failures go before code bugs (those usually need the doctor's fix first).
    `exclude`: row ids built tonight — a video that just failed QA after its in-night repairs gets a
    fresh full night tomorrow, not a third attempt on tonight's leftover minutes."""
    from . import heal
    hc = heal.hcfg(cfg)
    try:
        failed = [r for r in nc.query("Failed") if _healable(cfg, r) and r["_id"] not in (exclude or set())
                  and not r.get("Approve")]   # approved = owner publishes the render as is: don't rebuild it
    except Exception as e:  # noqa: BLE001
        log.warning("heal pass skipped: %s", e)
        return []
    # Bugs last (they usually need the doctor's fix first), then FEWEST heal attempts: a poison row
    # that fails every night must rotate behind rows nobody has tried yet, not eat every night.
    # Waiting nights (qa:unseen) count here too, or one video that can't be checked would take every night's slot.
    failed.sort(key=lambda r: (_last_kind(r) == "bug", _count(r, "heal") + _count(r, "wait"), str(r.get("_created") or "")))
    out = []
    for r in failed:
        if len(out) >= int(hc["per_night"]) or not _time_left(deadline):
            break
        n = _count(r, "heal") + 1
        if hc["max_nights"] and n > int(hc["max_nights"]):
            _give_up(nc, r, n - 1)
            continue
        r = {**r, "Alerts": _with_tag(r, f"heal:{n}", "heal:")}
        try:
            nc.update_row(r["_id"], {"Alerts": r["Alerts"]})
            res = heal_one(cfg, nc, r, n, guidance, feedback, past, recent, deadline)
        except Exception as e:  # noqa: BLE001 - one bad row/Notion flap must not abort the whole pass
            log.warning("heal of %r failed before/without a result: %s", r.get("Title"), e)
            continue
        if res.get("Status") == "Failed" and _last_kind(res) == "unseen":
            _still_waiting(nc, res, n - 1)
        out.append(res)
        log.info("heal %r -> %s", r.get("Title"), res.get("Status"))
    return out


def _still_waiting(nc, row: dict, heals: int) -> None:
    """The visual check could not run again: that night doesn't count towards heal.max_nights (nothing is known to be
    wrong with the video), and the owner hears about it once when it has waited three nights."""
    waits = _count(row, "wait") + 1
    alerts = _with_tag({"Alerts": _with_tag(row, f"heal:{heals}", "heal:")}, f"wait:{waits}", "wait:")
    alerts = _with_tag({"Alerts": alerts}, "qa:unseen", "qa:")       # stays the newest tag: _last_kind reads that one
    try:
        nc.update_row(row["_id"], {"Alerts": alerts})
        row["Alerts"] = alerts
    except Exception as e:  # noqa: BLE001
        log.warning("could not record the wait of %r: %s", row.get("Title"), e)
    if waits == 3:
        notify.alert("yt-auto: a video can't get its visual check", f"{row.get('Title')}: the check has not run for "
                     f"{waits} nights. It stays unpublished; tick Approve in Notion to publish it as is.", click=row.get("_url"))


def _give_up(nc, row: dict, nights: int) -> None:
    """A Failed row that has been healed heal.max_nights times without publishing: close it (Rejected) so it stops
    taking the night's first build slot. Set Status back to Failed (and clear its heal:N tag) to try it again."""
    note = (f"Gave up after {nights} heal nights (heal.max_nights). Set Status to Failed and remove the heal:N "
            f"tag in Alerts to try again.\n\n{row.get('QA Notes') or ''}")[:1900]
    try:
        nc.update_row(row["_id"], {"Status": "Rejected", "QA Notes": note})
        log.info("heal: gave up on %r after %d nights", row.get("Title"), nights)
        notify.event("yt-auto gave up on a video", f"{row.get('Title')}: {nights} heal nights without publishing")
    except Exception as e:  # noqa: BLE001
        log.warning("could not close %r: %s", row.get("Title"), e)


def _film_extras(cfg: dict, nc, job: Path, title: str, film_vals: dict, pv: dict) -> None:
    """After a film passes: QA + preview its vertical Short and add it as its own row (Source film-cut,
    Series = the film's title; it follows the film's approval and publishes after it)."""
    short = job / "short"
    if not (short / "video.mp4").exists():
        return
    try:
        from .cuts import finish_short
        finish_short(short, youtube_url(pv["video_id"], "film") if pv.get("video_id") else None)
        meta = json.loads((short / "metadata.json").read_text())
        qa = _qa(cfg, short)
        ok = qa["verdict"] != "fail"
        vals = {"Title": meta["title"], "Status": "Needs Approval" if ok else "Failed", "Format": "short",
                "Source": "film-cut", "Series": title, "Job": job_ref(cfg, short), "QA": qa["verdict"],
                "QA Notes": qa["notes"], "Duration (s)": meta.get("duration_s"),
                "Hook": meta["title"], "Script": " ".join(json.loads((short / "script.json").read_text()).get(
                    "lines", [{}])[0].get("text", "").split())[:1900]}
        if not ok:
            from . import heal
            vals["Alerts"] = f"qa:{heal.diagnose(qa_notes=qa['notes'])}"
        if ok:
            spv = preview(cfg, short)
            vals["QA Notes"] = f"{qa['notes']}\n\n{spv['note']}".strip()
            vals.update(_stash(cfg, nc, short))
            if spv.get("video_id"):
                vals.update({"Video ID": spv["video_id"], "YouTube URL": youtube_url(spv["video_id"], "short")})
            if film_vals.get("Approve"):
                vals["Approve"] = True
        nc.create_row(vals)
        log.info("short for %r -> %s (QA %s)", title, vals["Status"], qa["verdict"])
    except Exception as e:  # noqa: BLE001 - the film is fine without its Short
        log.error("short for %r failed: %s", title, e)


def _stash(cfg: dict, nc, job: Path) -> dict:
    """{"Crosspost": state} when this render will be cross-posted once it's live (social.stash), else {}."""
    from . import social
    try:
        st = social.stash(cfg, job)
        if st:
            social.ensure_schema(nc)
            return {social.COLUMN: st}
    except Exception as e:  # noqa: BLE001 - YouTube publishing never waits on cross-posting
        log.warning("crosspost stash failed for %s: %s", Path(job).name, e)
    return {}


def _ensure_schema(nc) -> None:
    from . import analytics
    try:
        analytics.ensure_schema(nc)
    except Exception as e:
        log.warning("could not add analytics columns to Notion: %s", e)


def _cadence(cfg: dict, nc, configured: int) -> int:
    """Apply the cadence rule (analytics.cadence); ntfy once when it first kicks in."""
    from . import analytics
    try:
        rows = nc.query(["Scheduled", "Live"])
        now = datetime.now(ZoneInfo(pcfg(cfg)["timezone"]))
        n, why = analytics.cadence(rows, now, configured, analytics.acfg(cfg))
    except Exception as e:
        log.warning("cadence rule skipped: %s", e)
        return configured
    if why:
        log.info("cadence: %s", why)
        recent = [r for r in rows if analytics.parse_cps(r.get("Checkpoints")).get("7d")]
        if recent and not any("cadence" in _tags(r) for r in recent[-14:]):
            notify.event("yt-auto: slowing down to 1 Short a night", why, tags=["turtle"])
            newest = recent[-1]
            nc.update_row(newest["_id"], {"Alerts": _with_tag(newest, "cadence")})
    return n


def _recent_scripts(nc, n: int = 30) -> list[dict]:
    try:
        rows = nc.query(["Needs Approval", "Scheduled", "Live", "Rejected"])
    except Exception as e:
        log.warning("could not read recent scripts: %s", e)
        return []
    return [{"title": r.get("Title") or "", "text": r.get("Script") or ""} for r in rows if r.get("Title")][-n:]


class BuildsFailed(RuntimeError):
    """Nightly finished but builds failed: exit non-zero so the Actions run is red (and the doctor runs)."""


def nightly_status(results: list[dict]) -> str | None:
    """Why the nightly should exit non-zero (red run -> the doctor writes a fix), or None. Only code
    bugs count: transient errors, timeouts and QA failures heal themselves on the next nights."""
    bugs = [r for r in results if r.get("_error") == "bug"]
    if bugs:
        return f"{len(bugs)} of {len(results)} build(s) failed with an error: " + "; ".join(
            str(r.get("Title") or r.get("Topic")) for r in bugs)
    made = [r for r in results if r.get("Status") in MADE]
    if results and not made:
        # Nothing reached Needs Approval/Scheduled/Live: a red run instead of a silent green one (the toon
        # pipeline built nothing for a week while every run said success, 2026-12-10..16).
        why = sorted({str(r.get("_error") or r.get("QA") or r.get("Status") or "?") for r in results})
        return f"nothing was built: {len(results)} attempt(s), none finished ({', '.join(why)})"
    return None


MADE = ("Needs Approval", "Scheduled", "Live")


DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]


def build_day(cfg: dict, now: datetime | None = None) -> bool:
    """publish.build_days: the Toronto weekdays a nightly builds on (default: every day). The nightly runs
    at ~02:30, so 'mon' means the film is made Monday night-early-morning and published Monday."""
    days = [d.lower()[:3] for d in ((cfg.get("publish") or {}).get("build_days") or DAYS)]
    now = now or datetime.now(ZoneInfo(pcfg(cfg)["timezone"]))
    return DAYS[now.weekday()] in days


def built_today(cfg: dict, nc, now: datetime | None = None) -> bool:
    """True if a row of the default format was already scripted/built on this Toronto day (a late
    duplicate nightly must not build a second film)."""
    tz = ZoneInfo(pcfg(cfg)["timezone"])
    now = now or datetime.now(tz)
    fmt = default_format(cfg)
    try:
        rows = nc.query(["Scripted", "Rendered", "Needs Approval", "Scheduled", "Live", "Failed"])
    except Exception as e:  # noqa: BLE001 - fail open: building is better than silently skipping
        log.warning("built_today check failed: %s", e)
        return False
    for r in rows:
        c = r.get("_created")
        if (r.get("Format") or "short") == fmt and r.get("Source") != "film-cut" and c:
            try:
                if datetime.fromisoformat(c.replace("Z", "+00:00")).astimezone(tz).date() == now.date():
                    return True
            except ValueError:
                continue
    return False


def compilation_due(cfg: dict, nc, now: datetime | None = None) -> list[dict] | None:
    """Films for this month's compilation, or None. Due once per calendar month when at least
    compilation.films Live films have not been in a compilation yet."""
    c = cfg.get("compilation") or {}
    if not c.get("enabled", True):
        return None
    n = int(c.get("films", 4))
    tz = ZoneInfo(pcfg(cfg)["timezone"])
    now = now or datetime.now(tz)
    rows = nc.query(["Needs Approval", "Scheduled", "Live", "Failed"])
    comps = [r for r in rows if (r.get("Format") or "") == "compilation"]
    # this month's: published this month, or built for this month (an unpublished one from an earlier
    # month, e.g. a Failed one being healed, must not block every later month)
    if any((_as_dt(r.get("Publish At"), tz) and _as_dt(r.get("Publish At"), tz).strftime("%Y%m") == now.strftime("%Y%m"))
           or (r.get("Topic") or "").startswith(f"comp:{now:%Y%m}") for r in comps):
        return None
    # a Failed one still counts: the heal pass finishes it, so its films must not go into a second one
    used = {s for r in comps for s in (r.get("Topic") or "").split(":")[-1].split(",") if s}
    films = []
    for r in rows:
        if r.get("Format") == "film" and r.get("Status") == "Live":
            job = (r.get("Job") or "")
            slug = re.sub(r"^\d{8}-|-film$", "", Path(job).name)
            if slug and slug not in used:
                films.append({"slug": slug, "subject": r.get("Title") or slug})
    return films[-n:] if len(films) >= n else None


def _nightly_publish(cfg: dict, nc) -> None:
    """The nightly's own publish pass -- except on CI, where publish runs in its own concurrency group every 30 min
    (sharing one group let the 05:30Z publish cron replace the queued nightly, 2026-12-15/16), so two publish passes
    never schedule the same row at once."""
    if os.environ.get("YT_AUTO_NIGHTLY_PUBLISH", "1") == "0":
        log.info("nightly: publish left to the */30 publish run")
        return
    publish(cfg, nc)


def nightly(cfg: dict, nc, count: int | None = None, build=None) -> list[dict]:
    """Re-check finished videos that only wait for a check (minutes), build the new video (one/day is the
    contract: it must not lose its night to a heal), then heal
    Failed rows with whatever CI time is left, then publish. Heal-first was the old order, but one poison
    row's repair loop ate whole nights on 2026-12-17..19 and the new build got the leftovers."""
    import time as _time

    from . import heal, learn
    _ensure_schema(nc)
    t_start = _time.time()
    deadline = t_start + float(heal.hcfg(cfg)["budget_min"]) * 60
    cfg["_job_end"] = t_start + float(heal.hcfg(cfg)["job_min"]) * 60   # directors cut their timeout to fit (toon.py)
    try:   # the CI job's own clock started at checkout, 10-25 min of installs ago: its 330 min cap counts those too
        cfg["_job_end"] = min(cfg["_job_end"], float(os.environ["JOB_STARTED"]) + 322 * 60)
    except (KeyError, ValueError):
        pass
    guidance, feedback = _guidance(nc), _feedback(nc)
    recent = _recent_scripts(nc)
    try:   # titles already made: Notion is the memory on ephemeral runners (out/ starts empty there)
        past = [r["Title"] for r in nc.query(["Needs Approval", "Scheduled", "Live", "Rejected"]) if r.get("Title")]
    except Exception as e:
        log.warning("could not read past titles: %s", e)
        past = []
    if build is None:
        _sweep_orphans(cfg, nc)   # a killed nightly's Scripted/Rendered rows -> Failed, healed below
        _close_legacy_failed(cfg, nc)   # retired-format Failed rows -> Rejected (board hygiene)
        from . import claudebudget   # weekly governor: pipeline share of Claude usage (owner target ~50%)
        bstate, bused, bcap = claudebudget.state(cfg)
        log.info("claude budget: %s (%d/%d tokens rolling 7d)", bstate, bused, bcap)
        if bstate == "exhausted":
            log.info("nightly: weekly Claude budget exhausted -- publishing only, builds resume next window")
            notify.alert("yt-auto: weekly Claude budget reached", f"{bused:,} tokens this week (cap {bcap:,})", tags=["battery_low"])
            _nightly_publish(cfg, nc)
            return []
        if bstate == "throttle":   # 70-100%: director sessions get half their usual timeout tonight
            for sec in ("toon", "film"):
                if isinstance(cfg.get(sec), dict) and cfg[sec].get("director_timeout_min"):
                    cfg[sec]["director_timeout_min"] = max(30, int(cfg[sec]["director_timeout_min"]) // 2)
            log.info("nightly: budget throttle -- director timeouts halved tonight")
            if bcap and bused >= 0.85 * bcap:   # early warning (owner, 2026-12-20): exhaustion likely within days
                notify.alert("yt-auto: Claude budget nearly used up",
                             f"{bused:,} of {bcap:,} pipeline tokens in rolling 7d ({bused * 100 // bcap}%); builds may stop within days",
                             tags=["battery_low"])
    checked = recheck_pass(cfg, nc) if build is None else set()

    def heal_now(dl: float = deadline, exclude: set[str] | None = None) -> list[dict]:
        return heal_pass(cfg, nc, guidance, feedback, past, recent, dl, checked | (exclude or set())) if build is None else []

    if count is None and not build_day(cfg):
        log.info("nightly: not a build day (publish.build_days); healing + publishing only")
        results = heal_now()
        _nightly_publish(cfg, nc)
        return results
    if count is None and built_today(cfg, nc):
        log.info("nightly: a video was already built today (Toronto); healing + publishing only")
        results = heal_now()
        _nightly_publish(cfg, nc)
        return results
    results: list[dict] = []
    count = count or _cadence(cfg, nc, per_night(cfg))
    queue = nc.query("Idea")
    queue.sort(key=lambda r: r.get("Source") != "follow-up")   # winners' follow-ups first (stable sort)
    ideas = queue[:count]
    while len(ideas) < count:
        ideas.append(nc.create_row({"Title": "(auto topic, writing script...)", "Status": "Idea",
                                    "Source": "auto", "Format": default_format(cfg)}))
    try:
        published = nc.query(["Scheduled", "Live"])
    except Exception as e:  # noqa: BLE001
        log.warning("could not read published rows for learning: %s", e)
        published = []

    def make(r: dict, dl: float | None = deadline) -> dict:
        if not _time_left(dl):
            log.info("nightly: out of time, %r waits for the next night", r.get("Title"))
            return {**r, "Status": "Idea", "_error": "deferred"}
        fmt = (r.get("Format") or default_format(cfg)).lower()
        picks = learn_picks(r) or learn.choose(cfg, published, fmt)
        return produce(cfg, nc, r, guidance, feedback, build, past, recent, levers=picks, deadline=dl)

    built = [make(r) for r in ideas]
    # A failed build shouldn't cost the day: try the next Idea once while the CI job still fits a director
    # session. Gated on the job end, not budget_min: a QA fail lands late, past budget_min, so the old gate
    # never let a retry start (2026-12-17..19).
    dcfg = cfg.get("toon") or cfg.get("film") or {}
    retry_dl = cfg["_job_end"] - (float(dcfg.get("director_reserve_min", 60)) +
                                  float(dcfg.get("director_min_start_min", 45))) * 60
    retries = int(pcfg(cfg).get("retry_on_fail", 1))
    tried = {r["_id"] for r in ideas}
    while retries > 0 and build is None and _time_left(retry_dl) and \
            sum(1 for r in built if r.get("Status") not in ("Failed", "Idea", "Rejected")) < count:
        nxt = [r for r in nc.query("Idea") if r["_id"] not in tried]
        if not nxt:
            break
        retries -= 1
        tried.add(nxt[0]["_id"])
        log.info("nightly: a build failed, trying the next idea: %s", nxt[0].get("Title"))
        built.append(make(nxt[0], dl=cfg["_job_end"]))
    results += built
    # Heal after the new build (see docstring) with the leftover time, under the same cut-off as the retry
    # (a heal row started later would be killed by the job cap) and excluding tonight's own builds. A heal
    # still resumes from cached stages.
    results += heal_now(retry_dl, exclude={r["_id"] for r in built})
    if build is None and _time_left(deadline):
        try:
            films = compilation_due(cfg, nc)
        except Exception as e:  # noqa: BLE001
            log.warning("compilation check failed: %s", e)
            films = None
        if films:
            from .cuts import build_compilation
            row = nc.create_row({"Title": "(monthly compilation, building...)", "Status": "Idea", "Source": "auto",
                                 "Format": "compilation",
                                 "Topic": f"comp:{datetime.now(ZoneInfo(pcfg(cfg)['timezone'])):%Y%m}:" +
                                          ",".join(f["slug"] for f in films)})
            results.append(produce(cfg, nc, row, guidance, feedback,
                                   lambda c, t, j, **kw: build_compilation(c, films, j), past, recent,
                                   deadline=deadline))
    _nightly_publish(cfg, nc)
    return results


# ---------------------------------------------------------------- weekly jobs

def stats(cfg: dict, nc, due_only: bool = False) -> dict:
    """Live analytics sweep (analytics.sweep): checkpoints, deep metrics, verdicts, follow-ups, alerts.
    due_only: the 30-min publish cron; only touches YouTube when a checkpoint is due or every ~6 h."""
    from . import analytics
    yt = _youtube_ready()
    if yt is None:
        log.warning("stats: YouTube not configured, skipping")
        return {"ran": False}
    out = analytics.sweep(cfg, nc, yt, due_only=due_only)
    try:   # thumbnail A/B/C rotation (cheap: only touches YouTube when a variant is due)
        from . import thumbtest
        out["thumbs"] = thumbtest.tick(cfg, nc, yt)
    except Exception as e:  # noqa: BLE001
        log.warning("thumbnail test tick failed: %s", e)
    if not due_only:   # full sweeps (weekly + manual): which YouTube searches bring viewers
        try:
            out["search_terms"] = search_terms_sweep(nc)
        except Exception as e:  # noqa: BLE001
            log.warning("search terms sweep failed: %s", e)
    if out.get("ran") or not due_only:   # live SEO/CTR experiments: retitle the weakest, keep what works
        try:
            from . import learn
            out["learn"] = learn.tick(cfg, nc, yt)
        except Exception as e:  # noqa: BLE001
            log.warning("learn tick failed: %s", e)
    return out


def search_terms_sweep(nc) -> int:
    """Store each live long-form video's top YouTube-search terms in Notion ("Search Terms"); the analyst
    and the researcher read them (metric-based SEO: double down on what people actually search)."""
    from . import seo
    from .analytics import age_hours
    now = datetime.now(ZoneInfo("UTC"))
    n = 0
    for r in nc.query("Live"):
        if not r.get("Video ID") or (age_hours(r, now) or 0) < 72:
            continue
        terms = seo.search_terms(r["Video ID"])
        if terms:
            nc.update_row(r["_id"], {"Search Terms": "; ".join(f"{t} ({int(v)})" for t, v in terms)[:1900]})
            n += 1
    return n


def research(cfg: dict, nc, n: int = 10) -> int:
    agents = _optional("agents")
    if agents is None or not hasattr(agents, "research_ideas"):
        log.warning("research: agents module unavailable, nothing to do")
        return 0
    rows = nc.query()
    titles = [r.get("Title", "") for r in rows if r.get("Title")]
    seen = {_norm(t) for t in titles} | {_norm(r.get("Topic", "")) for r in rows if r.get("Topic")}
    made = 0
    searched = [t for r in rows for t in (r.get("Search Terms") or "").split("; ") if t]
    for idea in (agents.research_ideas(cfg, titles, n, searched) if searched else agents.research_ideas(cfg, titles, n)):
        title = (idea.get("title") or "").strip()
        if not title or _norm(title) in seen:
            continue
        seen.add(_norm(title))
        nc.create_row({"Title": title, "Topic": idea.get("topic") or title, "Idea Notes": idea.get("notes", ""),
                       "Status": "Idea", "Source": "researcher", "Format": default_format(cfg)})
        made += 1
    log.info("research: %d new idea(s)", made)
    return made


ANALYZE_FIELDS = ["Title", "Topic", "Format", "Source", "QA", "Duration (s)", "Publish At", "Views", "Likes", "Search Terms",
                  "Avg View %", "Avg View (s)", "Stats Updated", "Views 1h", "Views 24h", "Views 72h", "Views 7d",
                  "Engaged Views", "Shares", "Subs Gained", "Comments", "Verdict", "Ratio 72h", "Hook",
                  "Hook Pattern", "Hook Check", "Series", "Script", "Levers"]


def analyze(cfg: dict, nc) -> bool:
    rows = [r for r in nc.query(["Scheduled", "Live"]) if r.get("Views") is not None]
    if not rows:
        log.info("analyze: no rows with stats yet")
        return False
    agents = _optional("agents")
    if agents is None or not hasattr(agents, "analyze"):
        log.warning("analyze: agents module unavailable")
        return False
    from . import analytics
    clean = [{k: (v.isoformat() if isinstance(v, (date, datetime)) else v) for k, v in r.items()
              if k in ANALYZE_FIELDS} for r in rows]
    a = analytics.acfg(cfg)
    current, _ = analytics.split_board(_guidance(nc))
    board = analytics.scoreboard(sorted(rows, key=lambda r: analytics.published_at(r) or datetime.min.astimezone()), a) + \
        analytics.experiments_section(cfg, rows)
    text = agents.analyze(cfg, clean, current, board)
    if not (text or "").strip():
        log.warning("analyze: empty result, What Works page left unchanged")
        return False
    nc.replace_page_text(analytics.merge_board(text, board))
    log.info("analyze: What Works page updated from %d row(s)", len(rows))
    return True


def requeue(cfg: dict, nc, run_id: str | None = None) -> int:
    """Failed rows (only those tagged by CI run `run_id`, if given) -> Idea. Used after a doctor fix."""
    n = 0
    for r in nc.query("Failed"):
        if (run_id and f"run:{run_id}" not in _tags(r)) or r.get("Approve"):   # approved: publishing as is
            continue
        nc.update_row(r["_id"], {"Status": "Idea", "QA": None,
                                 "QA Notes": f"Re-queued after a fix (run {run_id or 'manual'})."})
        n += 1
    log.info("requeue: %d row(s) back to Idea", n)
    print(n)
    return n


# ---------------------------------------------------------------- CLI

def _nightly_cli(cfg: dict, nc, count: int | None) -> list[dict]:
    from . import claudebudget
    try:
        results = nightly(cfg, nc, count)
    finally:
        claudebudget.flush(cfg)   # persist tonight's Claude tokens even when builds failed (weekly governor)
    why = nightly_status(results)
    if why:
        raise BuildsFailed(why)
    return results


def _console_error(msg: str) -> None:
    """The root logger only writes to out/logs/ (run_log), so a red run showed a bare 'exit code 1' in
    the Actions log. Print the reason to stderr too; on CI as an ::error:: annotation (run summary)."""
    msg = " ".join(str(msg).split())[:1000]
    print(f"::error::{msg}" if os.environ.get("GITHUB_ACTIONS") else f"ERROR {msg}", file=sys.stderr, flush=True)


def _run(name: str, fn, locked: bool):
    def handler(args, cfg) -> int:
        with run_log(cfg, name):
            try:
                with (pipeline_lock(cfg) if locked else contextlib.nullcontext()):
                    nc = _client()
                    fn(args, cfg, nc)
                return 0
            except BuildsFailed as e:   # rows + pushes are already done; just make the run red
                log.error("%s: %s", name, e)
                _console_error(f"{name}: {e}")
                return 1
            except Locked as e:
                log.info("%s skipped: %s", name, e)
                return 0
            except Exception as e:
                log.exception("%s failed: %s", name, e)
                _console_error(f"{name} failed: {type(e).__name__}: {e}")
                notify.event(f"yt-auto {name} failed", str(e)[:400], tags=["rotating_light"])
                return 1
    return handler


def register(sub) -> None:
    p = sub.add_parser("nightly", help="build videos from Notion ideas -> QA -> Needs Approval, then publish")
    p.add_argument("--count", type=int, default=None, help="videos to build (default publish.videos_per_night)")
    p.set_defaults(func=_run("nightly", lambda a, c, nc: _nightly_cli(c, nc, a.count), locked=True))

    p = sub.add_parser("publish", help="upload approved rows, mark rejected, flip Scheduled -> Live")
    p.set_defaults(func=_run("publish", lambda a, c, nc: publish(c, nc), locked=True))

    p = sub.add_parser("stats", help="analytics sweep: checkpoints, deep metrics, verdicts, alerts")
    p.add_argument("--due", action="store_true", help="only if a checkpoint is due or the last sweep is ~6 h old")
    p.set_defaults(func=_run("stats", lambda a, c, nc: stats(c, nc, a.due), locked=False))

    p = sub.add_parser("requeue", help="Failed rows -> Idea (after a fix)")
    p.add_argument("--run", default=None, help="only rows failed by this GitHub Actions run id")
    p.set_defaults(func=_run("requeue", lambda a, c, nc: requeue(c, nc, a.run), locked=False))

    p = sub.add_parser("research", help="researcher agent -> new Idea rows")
    p.add_argument("--n", type=int, default=10)
    p.set_defaults(func=_run("research", lambda a, c, nc: research(c, nc, a.n), locked=False))

    p = sub.add_parser("analyze", help="analyst agent -> rewrite the What Works page")
    p.set_defaults(func=_run("analyze", lambda a, c, nc: analyze(c, nc), locked=False))

    p = sub.add_parser("ntfy-topic", help="print the ntfy topic for phone notifications")
    p.add_argument("--test", action="store_true", help="also send a test push")
    p.set_defaults(func=lambda a, c: notify.cmd_topic(a, c))
