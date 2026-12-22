"""Cross-posting: every vertical video that goes public on YouTube also goes to TikTok and Instagram Reels,
through Zernio (zernio.com). The channel lives on YouTube, TikTok and Instagram only (Snapchat dropped 2026-12-09).

Zernio is one REST API for all of them. Its first two connected accounts are free (TikTok + Instagram), and it
is TikTok-audited, so posts are public. A personal TikTok app would only be allowed to post privately.

  yt-auto crosspost                 post what's due (runs after every 30-min `publish`; a no-op without ZERNIO_API_KEY)
  yt-auto crosspost --dry-run       show what's due and the captions, post nothing
  yt-auto crosspost --accounts      list the accounts connected in Zernio (setup check)

Flow:
  build    `stash` (finish / _film_extras): a vertical render of up to max_seconds is uploaded to the GitHub release
           `crosspost` (CI runners are ephemeral). The row's "Crosspost" column gets {asset, title, summary, tags}.
  post     `run` (publish cron): Live rows, at least delay_hours after Publish At and at most max_age_days old,
           with a platform not posted yet. The video is downloaded, uploaded once to Zernio (presigned URL) and
           posted to each platform. Results go back into "Crosspost": {p: {tiktok: {status, url, id, tries, at, error}}}.
  retry    a failed platform is retried every retry_hours, up to max_tries (self-healing, like heal.py). A post
           Zernio is still processing ("pending") is re-checked with GET /posts/{id}.
  tidy     once every enabled platform is done (or has given up), and for rejected rows, the release asset is deleted.

Consent: TikTok requires each post to be previewed and agreed to (content_preview_confirmed / express_consent_given).
Here that's approving the row in Notion. A video is only cross-posted after it was approved and went live on YouTube.
Failures are log-only (notify.event). The weekly report counts what went out (report.py).
"""

from __future__ import annotations

import json
import logging
import mimetypes
import os
import re
import subprocess
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

from . import notify

log = logging.getLogger("yt_auto.social")

API = "https://zernio.com/api/v1"
INSIGHTS = {"tiktok": "/analytics/tiktok/account-insights",          # follower_count + followers_gained
            "instagram": "/analytics/instagram/follower-history"}    # (Meta has no follower count in /insights)
NAMES = {"tiktok": "TikTok", "instagram": "Instagram", "snapchat": "Snapchat"}
COLUMN = "Crosspost"
PLATFORMS = ("tiktok", "instagram")
DONE = ("published", "gave_up")
DEFAULTS = {
    "enabled": True,
    "delay_hours": 1.0,        # after the YouTube video goes public
    "max_age_days": 7,         # never dump a backlog: older Live videos are skipped
    "per_run": 2,              # rows per publish run (the cron runs every 30 min)
    "retry_hours": 3.0,
    "max_tries": 8,
    "max_seconds": 180,        # longest video cross-posted (Reels and TikTok both allow 3 min and more)
    "release": "crosspost",    # GitHub release holding the vertical renders until they're posted
    "hashtags": ["#techhistory", "#errata"],   # added after the video's own tags
    "max_hashtags": 5,         # Instagram caps posts at 5 hashtags
    "ai_label": True,          # AI voice + AI-written script: label it (TikTok video_made_with_ai, IG isAiGenerated)
    "platforms": {"tiktok": {"enabled": True}, "instagram": {"enabled": True}},
}
CAPTION_MAX = {"tiktok": 2200, "instagram": 2200}


def ccfg(cfg: dict) -> dict:
    c = {**DEFAULTS, **(cfg.get("crosspost") or {})}
    plats = {p: {**DEFAULTS["platforms"].get(p, {}), **((cfg.get("crosspost") or {}).get("platforms") or {}).get(p, {})}
             for p in PLATFORMS}
    c["platforms"] = plats
    return c


def platforms(cfg: dict) -> list[str]:
    c = ccfg(cfg)
    return [p for p in PLATFORMS if c["platforms"][p].get("enabled")]


def api_key() -> str | None:
    return (os.environ.get("ZERNIO_API_KEY") or "").strip() or None


# ---------------------------------------------------------------- state (Notion JSON column)

def parse(row: dict) -> dict:
    try:
        st = json.loads(row.get(COLUMN) or "{}")
    except (TypeError, ValueError):
        st = {}
    st = st if isinstance(st, dict) else {}
    st.setdefault("p", {})
    return st


def dump(st: dict) -> str:
    s = json.dumps(st, ensure_ascii=False, separators=(",", ":"))
    if len(s) > 1990:   # Notion rich_text limit: drop the longest error messages first
        for v in st.get("p", {}).values():
            if v.get("error"):
                v["error"] = v["error"][:80]
        st["summary"] = (st.get("summary") or "")[:150]
        s = json.dumps(st, ensure_ascii=False, separators=(",", ":"))
    return s


def ensure_schema(nc) -> None:
    from . import notion
    notion.PROPS.setdefault(COLUMN, "rich_text")
    if hasattr(nc, "ensure_props"):
        nc.ensure_props({COLUMN: "rich_text"})


# ---------------------------------------------------------------- build time: keep the vertical render

def probe(video: Path) -> tuple[int, int, float]:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height:format=duration", "-of", "json", str(video)],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    s = (d.get("streams") or [{}])[0]
    return int(s.get("width") or 0), int(s.get("height") or 0), float((d.get("format") or {}).get("duration") or 0)


def asset_name(job: Path) -> str:
    job = Path(job)
    base = f"{job.parent.name}-short" if job.name == "short" else job.name
    return re.sub(r"[^A-Za-z0-9._-]+", "-", base).strip("-")[:120] + ".mp4"


def _meta_bits(meta: dict) -> tuple[str, list[str]]:
    desc = meta.get("description") or ""
    summary = " ".join(desc.split("\n\n")[0].split())
    if summary.startswith("#") or "{FILM_URL}" in summary or summary.lower().startswith("full story"):
        summary = ""
    tags = [t for t in dict.fromkeys(re.findall(r"#\w+", desc)) if t.lower() != "#shorts"]
    return summary[:300], tags


def _gh(args: list[str], cwd: Path, timeout: int = 900) -> subprocess.CompletedProcess:
    return subprocess.run(["gh", *args], cwd=cwd, capture_output=True, text=True, timeout=timeout)


def stash(cfg: dict, job: Path, probe_fn=probe, gh=_gh) -> str | None:
    """A passed render -> "Crosspost" JSON for its row, or None when it won't be cross-posted (crossposting
    off, landscape, too long). Uploads the video to the release so a later publish run can post it."""
    c = ccfg(cfg)
    video = Path(job) / "video.mp4"
    if not c.get("enabled") or not platforms(cfg) or not api_key() or not video.exists():
        return None   # no Zernio key yet: nothing is queued (and nothing piles up in the release)
    try:
        w, h, dur = probe_fn(video)
    except Exception as e:  # noqa: BLE001
        log.warning("crosspost: could not probe %s: %s", video, e)
        return None
    if h <= w or dur > float(c["max_seconds"]):
        return None
    try:
        meta = json.loads((Path(job) / "metadata.json").read_text())
    except (OSError, ValueError):
        meta = {}
    summary, tags = _meta_bits(meta)
    st = {"asset": asset_name(job), "title": meta.get("title") or "", "summary": summary, "tags": tags[:5],
          "s": round(dur, 1), "p": {}}
    soc = meta.get("social") or {}
    if soc.get("caption"):   # toons: the writer's search-first caption + topic hashtags (toon.social_meta)
        st["caption"] = " ".join(str(soc["caption"]).split())[:220]
        st["tags"] = [f"#{t.lstrip('#')}" for t in soc.get("hashtags") or []][:6] or tags[:5]
    root, tag = cfg["_root"], c["release"]
    try:
        if gh(["release", "view", tag], root, 60).returncode != 0:
            gh(["release", "create", tag, "--title", "Cross-post queue", "--latest=false", "--notes",
                "Vertical renders waiting to be cross-posted to TikTok / Instagram (yt-auto social.py). "
                "Each file is deleted once it's posted."], root, 60)
        with tempfile.TemporaryDirectory() as d:   # the asset is named after the file: link it under its own name
            tmp = Path(d) / st["asset"]
            tmp.symlink_to(video.resolve())
            r = gh(["release", "upload", tag, str(tmp), "--clobber"], root)
        if r.returncode != 0:
            raise RuntimeError((r.stderr or r.stdout or "").strip()[:300])
    except Exception as e:  # noqa: BLE001 - the local job dir still works on the laptop
        log.warning("crosspost: release upload failed for %s: %s", st["asset"], e)
        st["local_only"] = True
    return dump(st)


# ---------------------------------------------------------------- Zernio client

class ZernioError(RuntimeError):
    def __init__(self, code: int, body: dict | str):
        self.code, self.body = code, body
        msg = body.get("error") or body.get("message") if isinstance(body, dict) else body
        super().__init__(f"HTTP {code}: {str(msg)[:300]}")


class Zernio:
    def __init__(self, key: str, base: str = API, opener=urllib.request.urlopen):
        self.key, self.base, self.open = key, base.rstrip("/"), opener

    def _req(self, method: str, path: str, body: dict | None = None, headers: dict | None = None,
             ok=(200, 201, 207)) -> tuple[int, dict]:
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(f"{self.base}{path}", data=data, method=method, headers={
            "Authorization": f"Bearer {self.key}", "Content-Type": "application/json", "Accept": "application/json",
            "User-Agent": "yt-auto", **(headers or {})})
        try:
            with self.open(req, timeout=300) as r:
                code, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            code, raw = e.code, e.read()
        try:
            js = json.loads(raw or b"{}")
        except ValueError:
            js = {"error": raw[:300].decode("utf-8", "replace")}
        if code not in ok:
            raise ZernioError(code, js)
        return code, js

    def accounts(self) -> dict[str, dict]:
        """{platform: account} for the first active account per platform."""
        _, js = self._req("GET", "/accounts")
        out: dict[str, dict] = {}
        for a in js.get("accounts") or []:
            if a.get("isActive", True) and a.get("platform") and a["platform"] not in out:
                out[a["platform"]] = a
        return out

    def upload(self, video: Path) -> str:
        """Presigned upload -> the public URL to use in mediaItems."""
        ctype = mimetypes.guess_type(video.name)[0] or "video/mp4"
        _, js = self._req("POST", "/media/presign", {"filename": video.name, "contentType": ctype,
                                                     "size": video.stat().st_size})
        put = urllib.request.Request(js["uploadUrl"], data=video.read_bytes(), method="PUT",
                                     headers={"Content-Type": ctype})
        with self.open(put, timeout=900) as r:
            if r.status not in (200, 201, 204):
                raise ZernioError(r.status, "media upload failed")
        return js["publicUrl"]

    def post(self, body: dict, key: str) -> tuple[int, dict]:
        return self._req("POST", "/posts", body, {"Idempotency-Key": key}, ok=(200, 201, 207, 409))

    def get(self, post_id: str) -> dict:
        return self._req("GET", f"/posts/{post_id}")[1].get("post") or {}

    def retry(self, post_id: str) -> dict:
        return self._req("POST", f"/posts/{post_id}/retry")[1].get("post") or {}

    def analytics(self, platform: str, since: datetime, until: datetime) -> list[dict]:
        """Per-post analytics of the platform's posts published in the range, every page:
        [{_id (the analytics record), latePostId (OUR Zernio post id), platformPostUrl, analytics: {views, likes, ...}}].
        A 202 (Zernio still syncing from the platform) returns what was read so far; the next sweep gets the rest."""
        out: list[dict] = []
        for page in range(1, 21):
            q = urllib.parse.urlencode({"platform": platform, "fromDate": since.date().isoformat(),
                                        "toDate": until.date().isoformat(), "limit": 100, "page": page})
            try:
                code, js = self._req("GET", f"/analytics?{q}", ok=(200, 202))
            except ZernioError:
                if page == 1:
                    raise
                break          # keep the pages already read
            if code == 202:
                break
            out += js.get("posts") or []
            if not js.get("posts") or page >= int((js.get("pagination") or {}).get("pages") or 1):
                break
        return out

    def account_insights(self, platform: str, account_id: str, since: datetime, until: datetime) -> dict:
        """{follower_count, followers_gained} for the range (latest count, sum of gains); {} if not supported."""
        path = INSIGHTS.get(platform)
        if not path:
            return {}
        q = urllib.parse.urlencode({"accountId": account_id, "metrics": "follower_count,followers_gained",
                                    "fromDate": since.date().isoformat(), "toDate": until.date().isoformat(),
                                    "metricType": "total_value"})
        js = self._req("GET", f"{path}?{q}")[1]
        return {k: v.get("total") for k, v in (js.get("metrics") or {}).items() if isinstance(v, dict)}


# ---------------------------------------------------------------- captions + request bodies

def hashtags(cfg: dict, st: dict) -> list[str]:
    c = ccfg(cfg)
    tags = [t if t.startswith("#") else f"#{t}" for t in [*(st.get("tags") or []), *(c.get("hashtags") or [])]]
    seen, out = set(), []
    for t in tags:
        t = "#" + re.sub(r"\W", "", t[1:])
        if len(t) > 1 and t.lower() not in seen:
            seen.add(t.lower())
            out.append(t)
    return out[:int(c["max_hashtags"])]


def _clip(s: str, n: int) -> str:
    return s if len(s) <= n else s[:n - 1].rsplit(" ", 1)[0].rstrip(" ,.;:") + "…"


def caption(cfg: dict, st: dict, platform: str, row: dict | None = None) -> str:
    """Toons: the search-first caption (it already ends on a comment/save prompt) + hashtags; the toon is the whole
    story and both bios point to YouTube, so no 'Full story' line. Older rows: title, summary, handle, hashtags."""
    tags = hashtags(cfg, st)
    if st.get("caption"):
        return _clip("\n\n".join(p for p in (" ".join(st["caption"].split()), " ".join(tags)) if p),
                     CAPTION_MAX.get(platform, 2200))
    title = " ".join((st.get("title") or (row or {}).get("Title") or "").split())
    handle = ((cfg.get("channel") or {}).get("handle") or "").lstrip("@")
    parts = [title]
    if st.get("summary"):
        parts.append(st["summary"])
    if handle:
        parts.append(f"Full story on YouTube: @{handle}")
    if tags:
        parts.append(" ".join(tags))
    return _clip("\n\n".join(p for p in parts if p), CAPTION_MAX.get(platform, 2200))


def body_for(cfg: dict, st: dict, platform: str, account_id: str, url: str, row: dict | None = None) -> dict:
    c = ccfg(cfg)
    ai = bool(c.get("ai_label"))
    entry: dict = {"platform": platform, "accountId": account_id}
    body: dict = {"content": caption(cfg, st, platform, row), "mediaItems": [{"type": "video", "url": url}],
                  "platforms": [entry], "publishNow": True}
    if platform == "tiktok":
        body["tiktokSettings"] = {"privacy_level": "PUBLIC_TO_EVERYONE", "allow_comment": True, "allow_duet": True,
                                  "allow_stitch": True, "content_preview_confirmed": True,
                                  "express_consent_given": True, "video_made_with_ai": ai,
                                  "video_cover_timestamp_ms": 1000}
    elif platform == "instagram":
        entry["platformSpecificData"] = {"shareToFeed": True, "isAiGenerated": ai, "thumbOffset": 1000}
    return body


# ---------------------------------------------------------------- post time

def _dt(v) -> datetime | None:
    if not v:
        return None
    if isinstance(v, datetime):
        d = v
    else:
        try:
            d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def _iso(d: datetime) -> str:
    return d.astimezone(timezone.utc).isoformat(timespec="seconds")


def _wanted(cfg: dict, st: dict, connected: set[str] | None) -> list[str]:
    return [p for p in platforms(cfg) if connected is None or p in connected]


def todo(cfg: dict, st: dict, now: datetime, connected: set[str] | None = None) -> list[str]:
    """Platforms this row still needs a post attempt (or a status check) on, right now."""
    c = ccfg(cfg)
    out = []
    for p in _wanted(cfg, st, connected):
        e = st["p"].get(p) or {}
        if e.get("status") in DONE:
            continue
        if e.get("status") == "pending":
            out.append(p)
            continue
        if int(e.get("tries") or 0) >= int(c["max_tries"]):
            continue
        last = _dt(e.get("at"))
        if last and now - last < timedelta(hours=float(c["retry_hours"])):
            continue
        out.append(p)
    return out


def due(cfg: dict, rows: list[dict], now: datetime, connected: set[str] | None = None) -> list[tuple[dict, dict, list[str]]]:
    c = ccfg(cfg)
    out = []
    for r in rows:
        if r.get("Status") != "Live" or not r.get(COLUMN):
            continue
        st = parse(r)
        if not st.get("asset"):
            continue
        at = _dt(r.get("Publish At"))
        if at is None or now - at < timedelta(hours=float(c["delay_hours"])) \
                or now - at > timedelta(days=float(c["max_age_days"])):
            continue
        plats = todo(cfg, st, now, connected)
        if plats:
            out.append((r, st, plats))
    out.sort(key=lambda t: _dt(t[0].get("Publish At")))
    return out


def _video(cfg: dict, row: dict, st: dict, tmp: Path, gh=_gh) -> Path:
    from .pipeline import job_path
    if row.get("Job"):
        v = job_path(cfg, row["Job"]) / "video.mp4"
        if v.exists():
            return v
    r = gh(["release", "download", ccfg(cfg)["release"], "-p", st["asset"], "-D", str(tmp), "--clobber"],
           cfg["_root"], 1800)
    v = tmp / st["asset"]
    if r.returncode != 0 or not v.exists():
        raise FileNotFoundError(f"crosspost video {st['asset']} not in release {ccfg(cfg)['release']}: "
                                f"{(r.stderr or '').strip()[:200]}")
    return v


def _result(post: dict, platform: str) -> dict:
    ent = next((p for p in post.get("platforms") or [] if p.get("platform") == platform), {})
    s = ent.get("status") or post.get("status") or ""
    out = {"id": post.get("_id")}
    if s == "published":
        out.update(status="published", url=ent.get("platformPostUrl") or ent.get("platformPostId") or "")
    elif s in ("failed", "partial", "cancelled"):
        out.update(status="failed", error=(ent.get("errorMessage") or post.get("error") or s)[:300],
                   kind=ent.get("errorCategory") or "")
    else:   # publishing / scheduled / pending: Zernio is still on it
        out.update(status="pending")
    return out


def post_one(cfg: dict, client: Zernio, row: dict, st: dict, platform: str, account: dict, media_url,
             now: datetime) -> dict:
    """One platform for one row -> the new state entry (never raises)."""
    e = dict(st["p"].get(platform) or {})
    tries = int(e.get("tries") or 0)
    try:
        if e.get("status") == "pending" and e.get("id"):
            res = _result(client.get(e["id"]), platform)
            if res["status"] == "pending":
                started = _dt(e.get("first") or e.get("at"))
                if started and now - started > timedelta(hours=24):
                    res = {"status": "failed", "error": "still processing after 24 h", "id": e["id"]}
                else:
                    return {**e, **res}
            if res["status"] != "failed":
                return {**e, **res, "at": _iso(now)}
            return {**e, **res, "tries": tries + 1, "at": _iso(now)}
        if e.get("status") == "failed" and e.get("id"):   # Zernio re-runs just the failed platform
            try:
                res = _result(client.retry(e["id"]), platform)
                return {**e, **res, "tries": tries + 1, "at": _iso(now), "first": e.get("first") or _iso(now)}
            except ZernioError as err:
                if err.code not in (400, 404, 409, 422):
                    raise
        url = media_url()
        body = body_for(cfg, st, platform, account["_id"], url, row)
        code, js = client.post(body, f"yt-auto-{row['_id']}-{platform}-{tries}")
        if code == 409:
            existing = ((js.get("details") or {}).get("existingPostId"))
            if not existing:   # the same key is still being processed: look again next run
                return {**e, "status": "pending" if e.get("id") else e.get("status", ""), "at": _iso(now)}
            res = _result(client.get(existing), platform)
        else:
            res = _result(js.get("post") or {}, platform)
            if code == 207 and res["status"] != "published" and not res.get("error"):
                res.update(status="failed", error=str(js.get("error") or "partial publish")[:300])
        out = {**e, **res, "at": _iso(now), "first": e.get("first") or _iso(now)}
        if res["status"] == "failed":
            out["tries"] = tries + 1
        else:
            out.pop("error", None)
        return out
    except Exception as err:  # noqa: BLE001 - one platform never stops the others
        return {**e, "status": "failed", "error": f"{type(err).__name__}: {err}"[:300], "tries": tries + 1,
                "at": _iso(now)}


def finalize(cfg: dict, st: dict) -> None:
    """A platform out of tries -> gave_up (tidy then deletes the asset once nothing is left to post)."""
    c = ccfg(cfg)
    for e in st["p"].values():
        if e.get("status") == "failed" and int(e.get("tries") or 0) >= int(c["max_tries"]):
            e["status"] = "gave_up"


def _done_with_asset(cfg: dict, st: dict) -> bool:
    wanted = _wanted(cfg, st, None)
    return bool(wanted) and all((st["p"].get(p) or {}).get("status") in DONE for p in wanted)


def tidy(cfg: dict, nc, rows: list[dict], now: datetime, gh=_gh) -> int:
    """Delete release assets that are no longer needed: all posted, rejected, or past max_age_days."""
    c = ccfg(cfg)
    n = 0
    for r in rows:
        if not r.get(COLUMN):
            continue
        st = parse(r)
        if not st.get("asset") or st.get("gone") or st.get("local_only"):
            continue
        at = _dt(r.get("Publish At"))
        stale = r.get("Status") == "Rejected" or (r.get("Status") == "Live" and at is not None and
                                                  now - at > timedelta(days=float(c["max_age_days"]) + 1))
        if not (stale or _done_with_asset(cfg, st)):
            continue
        res = gh(["release", "delete-asset", c["release"], st["asset"], "-y"], cfg["_root"], 120)
        if res.returncode == 0 or "not found" in (res.stderr or "").lower():
            st["gone"] = True
            nc.update_row(r["_id"], {COLUMN: dump(st)})
            n += 1
    return n


def run(cfg: dict, nc, now: datetime | None = None, client: Zernio | None = None, dry_run: bool = False,
        gh=_gh) -> dict:
    summary = {"posted": 0, "pending": 0, "failed": 0, "rows": 0, "tidied": 0}
    c = ccfg(cfg)
    if not c.get("enabled") or not platforms(cfg):
        return summary
    key = api_key()
    if client is None and not key and not dry_run:
        log.info("crosspost: ZERNIO_API_KEY not set, nothing to do (see docs/social.md)")
        return summary
    now = now or datetime.now(timezone.utc)
    ensure_schema(nc)
    rows = nc.query(["Live", "Rejected"])
    client = client or (Zernio(key) if key else None)
    connected = None
    accounts: dict[str, dict] = {}
    if client is not None:
        accounts = client.accounts()
        connected = set(accounts)
        missing = [p for p in platforms(cfg) if p not in connected]
        if missing:
            log.info("crosspost: not connected in Zernio yet: %s", ", ".join(missing))
    work = due(cfg, rows, now, connected)[:int(c["per_run"])]
    for row, st, plats in work:
        summary["rows"] += 1
        if dry_run or client is None:
            for p in plats:
                print(f"--- {p}: {row.get('Title')}\n{caption(cfg, st, p, row)}\n")
            continue
        cache: dict[str, str] = {}

        def media_url(row=row, st=st, cache=cache) -> str:
            if "url" not in cache:
                with tempfile.TemporaryDirectory() as d:
                    cache["url"] = client.upload(_video(cfg, row, st, Path(d), gh))
            return cache["url"]

        for p in plats:
            e = post_one(cfg, client, row, st, p, accounts[p], media_url, now)
            st["p"][p] = e
            summary[{"published": "posted", "pending": "pending"}.get(e.get("status"), "failed")] += 1
            if e.get("status") == "published":
                log.info("crosspost: %s -> %s %s", row.get("Title"), p, e.get("url") or "")
            elif e.get("status") == "failed":
                log.warning("crosspost: %s -> %s failed (try %s): %s", row.get("Title"), p, e.get("tries"),
                            e.get("error"))
                notify.event(f"yt-auto: {p} post failed", f"{row.get('Title')}: {e.get('error')}"[:400],
                             click=row.get("_url"))
        finalize(cfg, st)
        nc.update_row(row["_id"], {COLUMN: dump(st)})
        row[COLUMN] = dump(st)
    if not dry_run:
        try:
            summary["tidied"] = tidy(cfg, nc, rows, now, gh)
        except Exception as e:  # noqa: BLE001
            log.warning("crosspost: tidy failed: %s", e)
    log.info("crosspost: %s", summary)
    return summary


# ---------------------------------------------------------------- stats (report + learning)

def numbers_of(post: dict) -> dict:
    """The post's analytics: top level, else (still empty there) its first platform entry."""
    own = [post.get("analytics"), *((p or {}).get("analytics") for p in post.get("platforms") or [])]
    own = [a for a in own if a]
    return next((a for a in own if views_of({"analytics": a}) is not None), own[0] if own else {})


def video_key(url) -> str:
    """The platform's own id in a post URL: /reel/ABC/?x=1 and /p/ABC are the same post. "" for any other URL."""
    m = re.search(r"/(?:video|reel|reels|p)/([\w-]+)", urllib.parse.urlsplit(str(url or "")).path)
    return m.group(1) if m else ""


def post_keys(post: dict) -> set[str]:
    """Every id our Crosspost state could know this analytics item by."""
    ents = [post, *(p or {} for p in post.get("platforms") or [])]
    keys = {post.get("latePostId"), post.get("_id")}
    for e in ents:
        keys |= {e.get("platformPostId"), video_key(e.get("platformPostUrl"))}
    return {str(k) for k in keys if k}


def views_of(post: dict) -> float | None:
    an = post.get("analytics") or {}
    for k in ("views", "plays", "videoViews", "video_views"):
        if an.get(k) is not None:
            return float(an[k])
    return None


V72 = (timedelta(hours=72), timedelta(hours=96))   # the 72 h snapshot is taken only inside this window, so a late
                                                   # sweep can't give an old post a head start in the learning loop


def sync_stats(cfg: dict, nc, now: datetime | None = None, client: "Zernio | None" = None,
               rows: list[dict] | None = None) -> int:
    """Latest views of every TikTok/Instagram post into the row's Crosspost state ("v"), plus a 72 h snapshot ("v72")
    for learn.py. Called from the 6-hourly stats sweep. Returns how many rows changed; never raises."""
    if not ccfg(cfg).get("enabled"):
        return 0
    if client is None:
        key = api_key()
        if not key:
            return 0
        client = Zernio(key)
    now = now or datetime.now(timezone.utc)
    # Keyed by OUR Zernio post id: a list item's `_id` is the analytics record, `latePostId` is the post we created
    # (2026-12-21: matching on `_id` never hit, so TikTok/Instagram views were never filled). Post URL as a fallback.
    stats: dict[tuple[str, str], dict] = {}
    for p in platforms(cfg):
        try:
            got, counted = client.analytics(p, now - timedelta(days=45), now), 0
            for post in got:
                an = numbers_of(post)
                v = views_of({"analytics": an})
                if v is None:
                    continue
                counted += 1
                rec = {"v": v}
                for k, f in (("l", "likes"), ("c", "comments"), ("s", "shares")):
                    if an.get(f) is not None:
                        rec[k] = an[f]
                for key in post_keys(post):
                    stats[(p, key)] = rec
            print(f"  crosspost stats: {p}: {len(got)} post(s) from Zernio, {counted} with a view count", flush=True)
        except Exception as e:  # noqa: BLE001
            print(f"  crosspost stats: {p} analytics unavailable: {e}", flush=True)
    if not stats:
        return 0
    followers: dict[str, int] = {}
    try:
        followers = {p: int(a["followersCount"]) for p, a in client.accounts().items() if a.get("followersCount") is not None}
    except Exception as e:  # noqa: BLE001
        print(f"  crosspost stats: followers unavailable: {type(e).__name__}", flush=True)
    ensure_schema(nc)   # without it Notion saves fail with KeyError: this step has its own process (2026-12-22)
    rows = rows if rows is not None else nc.query(["Scheduled", "Live"])

    def found(p: str, e: dict) -> dict | None:
        return stats.get((p, e.get("id") or "")) or stats.get((p, video_key(e.get("url"))))

    # The account's follower count ("f") is kept on its newest post Zernio lists; readers take the newest one.
    newest = {p: max((r for r in rows for e in [parse(r)["p"].get(p) or {}] if e.get("status") == "published" and found(p, e)),
                     key=lambda r: str(parse(r)["p"][p].get("first") or ""), default={}).get("_id") for p in followers}
    n = published = matched = 0
    for r in rows:
        if not r.get(COLUMN):
            continue
        st = parse(r)
        changed = False
        for p, e in st["p"].items():
            if e.get("status") != "published":
                continue
            published += 1
            rec = found(p, e)
            if rec is None:
                continue
            matched += 1
            if newest.get(p) == r["_id"]:
                rec = {**rec, "f": followers[p]}
            v = rec["v"]
            for k, val in rec.items():
                if e.get(k) != val:
                    e[k], changed = val, True
            t0 = _dt(e.get("first") or e.get("at"))
            if e.get("v72") is None and t0 and V72[0] <= now - t0 <= V72[1]:
                e["v72"], changed = v, True
        if changed:
            try:
                nc.update_row(r["_id"], {COLUMN: dump(st)})
                r[COLUMN] = dump(st)
                n += 1
            except Exception as e:  # noqa: BLE001
                print(f"  crosspost stats: {r.get('Title')} not saved: {type(e).__name__}", flush=True)
    print(f"  crosspost stats: {matched} of {published} published posts matched, {n} row(s) updated", flush=True)
    return n


def views72(row: dict) -> dict[str, float]:
    """{platform: views 72 h after posting} for learn.py (only the platforms that have the snapshot)."""
    if not row.get(COLUMN):
        return {}
    return {p: float(e["v72"]) for p, e in parse(row)["p"].items() if e.get("v72") is not None}


def _n(v) -> str:
    return "?" if v is None else f"{v:,.0f}"


def week_lines(cfg: dict, rows: list[dict], now: datetime, client: "Zernio | None" = None) -> list[str]:
    """One short line per platform for report.py: 'TikTok: 7 posts, 8,900 views, 300 followers (+55)'.
    Views are the latest views of this week's posts; followers come from Zernio (best effort)."""
    if not ccfg(cfg).get("enabled"):
        return []
    since = now - timedelta(days=7)
    posted: dict[str, int] = {}
    failing: dict[str, int] = {}
    views: dict[str, float] = {}
    likes: dict[str, float] = {}
    for r in rows:
        if not r.get(COLUMN):
            continue
        for p, e in parse(r)["p"].items():
            first, at = _dt(e.get("first") or e.get("at")), _dt(e.get("at"))
            if e.get("status") == "published" and first and first >= since:
                posted[p] = posted.get(p, 0) + 1
                if e.get("v") is not None:
                    views[p] = views.get(p, 0.0) + float(e["v"])
                if e.get("l") is not None:
                    likes[p] = likes.get(p, 0.0) + float(e["l"])
            elif e.get("status") in ("failed", "gave_up") and at and at >= since:
                failing[p] = failing.get(p, 0) + 1
    if client is None and api_key():
        client = Zernio(api_key())
    acc: dict[str, dict] = {}
    if client is not None:
        try:
            acc = client.accounts()
        except Exception as e:  # noqa: BLE001
            log.warning("weekly: Zernio accounts unavailable: %s", e)
    lines = []
    for p in platforms(cfg):
        fol: dict = {}
        if p in acc:
            try:
                fol = client.account_insights(p, acc[p]["_id"], since, now)
            except Exception as e:  # noqa: BLE001
                log.warning("weekly: %s followers unavailable: %s", p, e)
        if not posted.get(p) and not failing.get(p) and fol.get("follower_count") is None:
            continue
        n = posted.get(p, 0)
        bits = [f"{n} post" + ("" if n == 1 else "s")]
        if p in views:
            bits.append(f"{_n(views[p])} views")
        if p in likes:
            bits.append(f"{_n(likes[p])} likes")
        if fol.get("follower_count") is not None:
            g = fol.get("followers_gained")
            bits.append(f"{_n(fol['follower_count'])} followers" + (f" (+{g:,.0f})" if g else ""))
        if failing.get(p):
            bits.append(f"{failing[p]} failing")
        lines.append(f"{NAMES.get(p, p)}: " + ", ".join(bits))
    return lines


# ---------------------------------------------------------------- CLI

def register(sub) -> None:
    from .pipeline import _run
    p = sub.add_parser("crosspost", help="post live vertical videos to TikTok / Instagram via Zernio")
    p.add_argument("--dry-run", action="store_true", help="show what's due and the captions, post nothing")
    p.add_argument("--accounts", action="store_true", help="list the accounts connected in Zernio")

    def go(a, c, nc):
        if a.accounts:
            key = api_key()
            if not key:
                raise SystemExit("ZERNIO_API_KEY is not set")
            for plat, acc in Zernio(key).accounts().items():
                print(f"{plat:10} @{acc.get('username')}  ({acc.get('displayName') or ''})  id {acc.get('_id')}")
            return
        run(c, nc, dry_run=a.dry_run)

    p.set_defaults(func=_run("crosspost", go, locked=False))
