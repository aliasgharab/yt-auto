"""Self-healing helpers: transient-error detection + retry with backoff, and the preflight check.

Transient = worth retrying and NOT a bug: network drops, timeouts, 429/5xx, Hugging Face download
hiccups, Claude overload / usage-limit. A Short whose build still fails for a transient reason after
the retries goes back to Idea (tried again next night) instead of Failed.

  yt-auto preflight      every login and key works (Notion, YouTube, Claude, Zernio, Kaggle; Chatterbox loads);
                         a broken one pushes an alert to the phone at once; exit 1 if anything fails
  yt-auto preflight --quick   the same without the Claude call and Chatterbox (the 6-hourly login check)
"""

from __future__ import annotations

import json
import logging
import random
import re
import shutil
import socket
import subprocess
import time
import urllib.error
from pathlib import Path

from . import notify

log = logging.getLogger("yt_auto.heal")

TRANSIENT_RX = re.compile(
    r"timed? ?out|timeout|temporar(y|ily)|connection (reset|refused|aborted|error)|remotedisconnected|"
    r"incompleteread|broken pipe|network is unreachable|name resolution|name or service not known|"
    r"max retries exceeded|too many requests|rate.?limit|\b(429|500|502|503|504|529)\b|overloaded|"
    r"service unavailable|bad gateway|internal server error|usage limit|hit your [^.·\n]{0,40}limit|try again|"
    r"huggingface|hf_hub|hub\.huggingface|cas-bridge|xethub|ssl(error|: )|eof occurred",
    re.I)

USAGE_RX = re.compile(r"usage.?limit|hit your [^.·\n]{0,40}limit", re.I)

# never transient, even if the text matches the regex above (needs a human / code fix)
PERMANENT_RX = re.compile(r"invalid_grant|unauthori[sz]ed|\b401\b|\b403\b|forbidden|not connected|"
                          r"quotaexceeded|quota exceeded|lacks the|invalid api key|please run /login", re.I)


def _chain(exc: BaseException):
    seen = set()
    while exc is not None and id(exc) not in seen:
        seen.add(id(exc))
        yield exc
        exc = exc.__cause__ or exc.__context__


def is_transient(exc: BaseException) -> bool:
    if getattr(exc, "reject_reason", None):   # a story the rules reject: retrying writes the same story again
        return False
    for e in _chain(exc):   # an exception that knows (toon.DirectorFailed): trust it over regexes on its text
        t = getattr(e, "transient", None)
        if isinstance(t, bool):
            return t
    text = " ".join(f"{type(e).__name__}: {e}" for e in _chain(exc))
    if isinstance(exc, subprocess.CalledProcessError):
        text += f" {exc.stderr or ''} {exc.output or ''}"
    if PERMANENT_RX.search(text):
        return False
    for e in _chain(exc):
        if isinstance(e, (TimeoutError, socket.timeout, ConnectionError, urllib.error.URLError)):
            return True
        status = getattr(getattr(e, "resp", None), "status", None) or getattr(e, "code", None)
        if isinstance(status, int) and (status == 429 or 500 <= status < 600):
            return True
    return bool(TRANSIENT_RX.search(text))


HEAL_DEFAULTS = {
    "build_tries": 2,          # attempts per build on transient errors inside one night
    "repairs_per_night": 1,    # targeted repair passes after a QA fail, in the same night (time allowing)
    "rebuild_after": 2,        # after this many failed repair nights, rebuild from the topic (QA notes as feedback)
    "per_night": 2,            # failed rows the nightly tries to heal before making new videos
    "budget_min": 240,         # nightly stops STARTING heal/build work after this many minutes (job cap 330)
    "max_nights": 4,           # heal nights before a Failed row is closed (user, 2026-12-16; was 0 = never)
    "max_requeues": 2,         # transient back-to-Idea requeues before the row goes to the heal pass instead
    "job_min": 315,            # minutes of the CI job the nightly may use (cap 330, minus checkout/setup)
}


def hcfg(cfg: dict) -> dict:
    return {**HEAL_DEFAULTS, **(cfg.get("heal") or {})}


# What a failure is, from the exception and/or the QA notes. Decides the fix:
#   transient -> same work again later      timeout -> resume (every stage is cached) and continue
#   visual    -> scene repair + re-render   audio   -> re-render + re-master
#   script    -> rewrite the script with the QA notes, then rebuild from it
#   unseen    -> only the visual check couldn't run (Claude limit, timeout): keep the video, check it again next night
#   bug       -> doctor (code fix PR) and retry after it      unknown -> rebuild with the notes as feedback
_VISUAL_RX = re.compile(r"\[fail\][^\n]*(frame_|blank frames|black gaps|clipped|cut off|overlap|off the|motion gate|face check|camera check)",
                        re.I)
_AUDIO_RX = re.compile(r"\[fail\][^\n]*(audio|peak|lufs|loud|clipping|speech|whisper|silence)", re.I)
_SCRIPT_RX = re.compile(r"\[fail\][^\n]*script", re.I)


UNSEEN = "[fail] visual check could not run"      # agents.qa_review writes it; owner 2026-12-22: wait, don't publish


def _without_unseen(qa_notes: str) -> str:
    return "\n".join(ln for ln in (qa_notes or "").splitlines() if not ln.startswith(UNSEEN))


def diagnose(exc: BaseException | None = None, qa_notes: str = "") -> str:
    if exc is not None:
        if any(isinstance(e, subprocess.TimeoutExpired) for e in _chain(exc)) or \
                re.search(r"timed out after \d+", str(exc), re.I) or \
                re.search(r"even after a rewrite to length", str(exc), re.I):
            # length give-up resumes like a timeout: cached voice -> next night rewrites to a fresh
            # measured target. It is NOT a bug: the doctor must not fire for pace drift (2026-12-13).
            return "timeout"
        return "transient" if is_transient(exc) else "bug"
    notes = _without_unseen(qa_notes)
    if UNSEEN in (qa_notes or "") and "[fail]" not in notes:
        return "unseen"
    if _SCRIPT_RX.search(notes):
        return "script"
    if _VISUAL_RX.search(notes):
        return "visual"
    if _AUDIO_RX.search(notes):
        return "audio"
    return "unknown"


def fail_lines(qa_notes: str, kind: str | None = None) -> str:
    """The [fail] lines of QA notes (optionally only one kind: visual/audio/script)."""
    rx = {"visual": _VISUAL_RX, "audio": _AUDIO_RX, "script": _SCRIPT_RX}.get(kind or "")
    return "\n".join(ln for ln in (_without_unseen(qa_notes) if rx else qa_notes or "").splitlines()
                     if ln.startswith("[fail]") and (rx is None or rx.search(ln)))


def gave_up_tonight(job: Path) -> bool:
    """The last repair of this job gave up: pipeline.finish then keeps its QA fail as it stands. Judging the same video
    again could pass it (while Claude is limited the visual check only warns), and another repair would hit the same wall."""
    try:
        return json.loads((Path(job) / "build.json").read_text()).get("repair") == "gave_up"
    except (OSError, ValueError):
        return False


def retry(fn, tries: int = 3, base: float = 5.0, sleep=time.sleep, what: str = "call", deadline: float | None = None):
    """Run fn(); on a transient error retry up to `tries` total with exponential backoff + jitter.
    With a deadline (epoch): never START another attempt once it has passed -- a build retry is the
    expensive kind (a 150-min director timeout is 'transient' by text), and the CI job cap kills
    the run mid-attempt, orphaning the row (pipeline._sweep_orphans is the backstop, not the plan)."""
    for attempt in range(1, tries + 1):
        try:
            return fn()
        except Exception as e:
            if attempt >= tries or getattr(e, "no_retry", False) or not is_transient(e) or \
                    (deadline is not None and time.time() >= deadline):
                raise   # no_retry: e.g. toon.DirectorTimeout -- it already resumed its own session once
            if USAGE_RX.search(str(e)):
                raise   # Claude's usage limit resets in hours, not seconds: the row goes back to Idea instead
            wait = base * 2 ** (attempt - 1) * (1 + random.random() / 2)
            log.warning("%s: transient error (%s: %s); retry %d/%d in %.0fs", what, type(e).__name__,
                        str(e)[:200], attempt + 1, tries, wait)
            sleep(wait)


# ---------------------------------------------------------------- preflight

def _check_notion(cfg):
    from .notion import Notion
    Notion().check()
    return "ok"


def _check_youtube(cfg):
    from . import youtube
    if not youtube.is_configured():
        raise RuntimeError("YouTube credentials missing")
    yt = youtube._youtube(manage=True)          # refreshes the token: catches revoked/expired logins
    items = yt.channels().list(part="snippet", mine=True).execute().get("items") or []
    if not items:
        raise RuntimeError("token works but the account has no channel")
    youtube._analytics()
    return items[0]["snippet"]["title"]


def _check_claude(cfg):
    res = subprocess.run(["claude", "-p", "--model", "haiku", "--tools", "", "--no-session-persistence",
                          "Reply with exactly: OK"], capture_output=True, text=True, timeout=180)
    if res.returncode != 0 or "OK" not in res.stdout:
        raise RuntimeError(f"claude CLI: rc={res.returncode} {(res.stderr or res.stdout)[-300:]}")
    return "ok"


def _check_chatterbox(cfg):
    if (cfg.get("duo") or {}).get("voice_backend") != "clone":
        return "skipped (voice_backend is not clone)"
    py = cfg["_root"] / "tools/clone/.venv/bin/python"
    if not py.exists():
        raise RuntimeError(f"Chatterbox venv missing: {py}")
    res = subprocess.run([str(py), "-c", "from chatterbox.tts import ChatterboxTTS; "
                          "ChatterboxTTS.from_pretrained(device='cpu'); print('LOADED')"],
                         capture_output=True, text=True, timeout=1800)
    if res.returncode != 0 or "LOADED" not in res.stdout:
        raise RuntimeError(f"Chatterbox failed to load: {(res.stderr or res.stdout)[-500:]}")
    return "loaded"


def _check_zernio(cfg):
    from . import social
    if not social.ccfg(cfg).get("enabled") or not social.platforms(cfg):
        return "skipped (cross-posting off)"
    key = social.api_key()
    if not key:
        return "skipped (no ZERNIO_API_KEY: cross-posting is off until it exists)"
    accs = social.Zernio(key).accounts()      # 401 here = the key was revoked
    missing = [p for p in social.platforms(cfg) if p not in accs]
    if missing:
        raise RuntimeError(f"not connected (or disconnected) in Zernio: {', '.join(missing)}")
    return ", ".join(f"{p} @{accs[p].get('username')}" for p in social.platforms(cfg))


KAGGLE_API = "https://www.kaggle.com/api/v1/kernels/list?user={user}&pageSize=1"   # 200 with the key, 401 without
                                                                                 # (checked 2026-12-10)


def _check_kaggle(cfg, opener=None):
    """The Kaggle key still works (a 401/403 is a broken key; anything else is Kaggle's problem, not a login)."""
    import base64
    import json as _json
    import os
    import urllib.request
    from pathlib import Path
    k = (cfg.get("toon") or {}).get("kaggle") or {}
    if (cfg.get("default_format") != "toon") or not (k.get("voice", True) or k.get("render", True)):
        return "skipped (no Kaggle jobs)"
    u, key = os.environ.get("KAGGLE_USERNAME"), os.environ.get("KAGGLE_KEY")
    kj = Path.home() / ".kaggle/kaggle.json"
    if not (u and key) and kj.exists():
        d = _json.loads(kj.read_text())
        u, key = d.get("username"), d.get("key")
    if not (u and key):
        return "skipped (no Kaggle login: voice and render run on the CPU)"
    cli = shutil.which("kaggle")
    if cli:   # the REST check below can pass while the CLI itself crashes on import (uv tool env missing `six`, 2026-12-12)
        import subprocess
        res = subprocess.run([cli, "--version"], capture_output=True, text=True, timeout=60)
        if res.returncode != 0:
            raise RuntimeError(f"kaggle CLI broken: {(res.stderr or res.stdout)[-300:]}")
    auth = base64.b64encode(f"{u}:{key}".encode()).decode()
    req = urllib.request.Request(KAGGLE_API.format(user=u), headers={"Authorization": f"Basic {auth}"})
    try:
        with (opener or urllib.request.urlopen)(req, timeout=30) as r:
            r.read()
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise RuntimeError(f"Kaggle rejected the key for {u} (HTTP {e.code})") from None
        return f"unverified (Kaggle HTTP {e.code})"
    return u


def _check_fallback(cfg):
    """The opencode free-model fallback (helper.call_json force=True): is the binary here and does
    its model catalogue contain a configured fallback model? Missing binary = this job type does
    not install it (publish) -> clean skip; present-but-catalogue-broken -> fail (it is the only
    thing standing between a Claude limit and a dead pipeline)."""
    import subprocess
    from . import helper
    oc = helper._bin()
    if not oc:
        return "skipped (opencode not installed in this job)"
    res = subprocess.run([oc, "models"], capture_output=True, text=True, timeout=120)
    if res.returncode != 0:
        raise RuntimeError(f"opencode models failed ({res.returncode}): {(res.stderr or res.stdout)[-300:]}")
    listed = set(res.stdout.split())
    avail = [m for m in helper.fallback_models(cfg) if m in listed]
    if not avail:
        raise RuntimeError(f"no fallback model in the opencode catalogue (want one of "
                           f"{helper.fallback_models(cfg)}; catalogue has {len(listed)} models)")
    return f"ok ({avail[0]} via opencode)"


def _check_assets(cfg):
    """CI only: the private yt-auto-assets release is reachable with ASSETS_TOKEN. The Assets step
    is a hard nightly gate, but nothing checked it: an expired token failed setup with no alert
    (and the doctor only reacts to a failed nightly *step*). Checked via the release listing --
    the preflight job itself never downloads the bundle."""
    import os
    import subprocess
    if os.environ.get("GITHUB_ACTIONS") != "true":
        return "skipped (local run)"
    token = os.environ.get("ASSETS_TOKEN")
    if not token:
        raise RuntimeError("ASSETS_TOKEN secret is missing (the nightly Assets step would fail)")
    owner = os.environ.get("GITHUB_REPOSITORY_OWNER") or "aliasgharab"
    res = subprocess.run(["gh", "release", "view", "assets", "-R", f"{owner}/yt-auto-assets",
                          "--json", "tagName"], capture_output=True, text=True, timeout=60,
                         env={**os.environ, "GH_TOKEN": token})
    if res.returncode != 0:
        raise RuntimeError(f"assets release unreachable (ASSETS_TOKEN expired?): {(res.stderr or res.stdout)[-300:]}")
    return "ok"


CHECKS = {"notion": _check_notion, "youtube": _check_youtube, "claude": _check_claude,
          "chatterbox": _check_chatterbox, "zernio": _check_zernio, "kaggle": _check_kaggle,
          "assets": _check_assets, "fallback": _check_fallback}
QUICK = ("notion", "youtube", "zernio", "kaggle")     # no model call, no model load: cheap enough every 6 h

# what to do, in one line, for each broken login (shown in the phone alert)
FIX = {
    "notion": "the Notion token was revoked or the board isn't shared with the integration any more (docs/ci-setup.md)",
    "youtube": "sign in to YouTube again and update the YOUTUBE_TOKEN secret (docs/youtube-setup.md)",
    "claude": "run `claude setup-token` anywhere and update the CLAUDE_CODE_OAUTH_TOKEN secret",
    "chatterbox": "the CPU voice model failed to load (see the run log)",
    "zernio": "reconnect TikTok/Instagram in Zernio (Connections), or save a new ZERNIO_API_KEY secret",
    "kaggle": "save a new Kaggle key as the KAGGLE_KEY secret; voice and render use the CPU meanwhile",
    "fallback": "the opencode free-model fallback is broken (see the run log): when Claude usage runs out, builds will re-queue instead of falling back",
}


def preflight(cfg: dict, checks: dict | None = None, sleep=time.sleep) -> dict:
    """{name: (ok, detail)}; each check gets the transient retries. ntfy once if anything is broken."""
    out = {}
    for name, fn in (checks or CHECKS).items():
        try:
            out[name] = (True, str(retry(lambda: fn(cfg), tries=3, base=10, sleep=sleep, what=name)))
        except Exception as e:
            out[name] = (False, f"{type(e).__name__}: {str(e)[:300]}")
        log.info("preflight %-10s %s  %s", name, "OK  " if out[name][0] else "FAIL", out[name][1])
    bad = {k: v[1] for k, v in out.items() if not v[0]}
    if bad:
        from .pipeline import ci_run_url
        notify.alert(f"yt-auto: {', '.join(bad)} login broken",
                     "\n".join(f"{k}: {v}\nFix: {FIX.get(k, 'see the run log')}" for k, v in bad.items())[:1500],
                     click=ci_run_url())
    return out


def register(sub) -> None:
    p = sub.add_parser("preflight", help="check every login and key; a broken one pushes an alert at once")
    p.add_argument("--skip", action="append", default=[], choices=list(CHECKS), help="skip a check")
    p.add_argument("--quick", action="store_true", help=f"only {', '.join(QUICK)} (no Claude call, no model load)")

    def run(a, cfg):
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        res = preflight(cfg, {k: v for k, v in CHECKS.items() if k not in a.skip and (not a.quick or k in QUICK)})
        return 0 if all(ok for ok, _ in res.values()) else 1
    p.set_defaults(func=run)
