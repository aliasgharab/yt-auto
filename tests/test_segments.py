import json
from pathlib import Path

import pytest

from yt_auto import segments


def test_plan_widens_to_keyframes_and_merges():
    keys = [0, 100, 250, 400, 600]
    assert segments.plan([], keys, 900) == []
    assert segments.plan([120, 121, 122], keys, 900) == [(100, 250)]
    assert segments.plan([650, 651], keys, 900) == [(600, 900)]           # past the last keyframe: to the end
    # two runs a keyframe apart are merged (one render, one bundle) when the gap is small
    assert segments.plan([110, 260], keys, 900, merge_gap=90) == [(100, 400)]
    assert segments.plan([110, 610], keys, 900, merge_gap=90) == [(100, 250), (600, 900)]
    # too much changed: render everything
    assert segments.plan(list(range(0, 500)), keys, 900) is None


def test_changed_frames_untrusted_counts_as_changed():
    assert segments.changed_frames(["a", "b", "c", None], ["a", "x", None, "d"]) == [1, 2, 3]


def _state(**kw):
    s = {"comp": "FilmX", "width": 1920, "height": 1080, "fps": 30, "duration": 6, "range": [0, 5],
         "engine": "4.0.545", "props": segments.props_key(None),
         "frames": ["a", "b", "c", "d", "e", "f"]}
    s.update(kw)
    return s


def test_why_not_full_render(tmp_path: Path):
    v = tmp_path / "video.mp4"
    assert segments.why_not(None, _state(), v) == "no fingerprints of the previous render"
    assert segments.why_not(_state(), None, v).startswith("no fingerprints for the new code")
    assert segments.why_not(_state(), _state(), None) == "no previous video"
    assert "duration changed" in segments.why_not(_state(), _state(duration=7), v)
    assert "comp changed" in segments.why_not(_state(), _state(comp="FilmY"), v)
    assert "engine changed" in segments.why_not(_state(), _state(engine="4.0.600"), v)
    assert segments.why_not(_state(), _state(frames=list("abXdef")), v) is None


def test_state_from_probe(tmp_path: Path):
    rep = {"comp": "FilmX", "width": 1920, "height": 1080, "fps": 30, "durationInFrames": 3, "range": [0, 2],
           "hashes": {"0": "h0", "1": None, "2": "h2"}}
    st = segments.state_from_probe(tmp_path, rep)
    assert st["frames"] == ["h0", None, "h2"] and st["duration"] == 3
    assert segments.state_from_probe(tmp_path, {**rep, "hashes": None}) is None


class FakeMedia:
    """Stand-ins for ffprobe/ffmpeg: videos are dicts of {frames, keys} kept by path."""

    def __init__(self, monkeypatch, prev_frames=300, keys=(0, 90, 180, 270)):
        self.files = {}
        self.calls = []
        self.stream = {"codec_name": "h264", "profile": "High", "extradata_hash": "SHA256:x"}
        monkeypatch.setattr(segments, "video_info", self.video_info)
        monkeypatch.setattr(segments, "split_at", self.split_at)
        monkeypatch.setattr(segments, "concat", self.concat)
        monkeypatch.setattr(segments, "mux", self.mux)
        monkeypatch.setattr(segments, "_duration", lambda p, s: self.files[str(p)]["frames"] / 30)
        self.prev = dict(frames=prev_frames, keys=list(keys))

    def video_info(self, p):
        f = self.files[str(p)]
        return {"frames": f["frames"], "keys": f.get("keys", [0]), "stream": f.get("stream", self.stream)}

    def split_at(self, video, cuts, out_dir):
        bounds = [0, *cuts, self.files[str(video)]["frames"]]
        out = []
        for i, (a, b) in enumerate(zip(bounds, bounds[1:])):
            p = out_dir / f"part{i:03d}.mp4"
            self.files[str(p)] = {"frames": b - a, "src": ("old", a, b)}
            out.append(p)
        self.calls.append(("split", cuts))
        return out

    def concat(self, parts, out):
        self.calls.append(("concat", [self.files[str(p)]["src"] for p in parts]))
        self.files[str(out)] = {"frames": sum(self.files[str(p)]["frames"] for p in parts)}

    def mux(self, video, audio, out):
        self.calls.append(("mux", Path(audio).name))
        self.files[str(out)] = {"frames": self.files[str(video)]["frames"]}

    def render(self, root, cmd):
        out = cmd[4]
        if "--codec=wav" in cmd:
            self.calls.append(("audio", cmd))
            return
        a, b = map(int, next(c for c in cmd if c.startswith("--frames=")).split("=")[1].split("-"))
        self.files[out] = {"frames": b - a + 1, "src": ("new", a, b + 1)}
        self.calls.append(("render", cmd))


def _job(tmp_path, media, old_frames):
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_bytes(b"x")
    media.files[str(job / "video.mp4")] = media.prev
    (job / segments.STATE).write_text(json.dumps(_state(duration=300, range=[0, 299], frames=old_frames)))
    return job


def test_rerender_splices_only_changed_ranges(tmp_path: Path, monkeypatch):
    m = FakeMedia(monkeypatch)
    old = [f"h{i}" for i in range(300)]
    new = list(old)
    for i in (100, 101, 102):
        new[i] = "changed"
    job = _job(tmp_path, m, old)
    raw, stats = segments.rerender(tmp_path, "FilmX", job, _state(duration=300, range=[0, 299], frames=new), run=m.render)
    assert raw == job / "raw.mp4"
    (render,) = [c[1] for c in m.calls if c[0] == "render"]
    assert render[:5] == ["npx", "remotion", "render", "FilmX", str(job / "segments/seg00.mp4")]
    assert "--frames=90-179" in render and "--muted" in render and "--gl=swangle" in render
    assert ("split", [90, 180]) in m.calls
    assert ("concat", [("old", 0, 90), ("new", 90, 180), ("old", 180, 300)]) in m.calls
    # the soundtrack: always a fresh audio-only render of the whole film
    (audio,) = [c[1] for c in m.calls if c[0] == "audio"]
    assert audio[4].endswith("audio.wav") and "--codec=wav" in audio and not any(a.startswith("--frames") for a in audio)
    assert ("mux", "audio.wav") in m.calls
    assert stats["rerendered"] == 90 and stats["changed"] == 3


def test_rerender_change_at_the_end(tmp_path: Path, monkeypatch):
    m = FakeMedia(monkeypatch)
    old = [f"h{i}" for i in range(300)]
    job = _job(tmp_path, m, old)
    _, stats = segments.rerender(tmp_path, "FilmX", job, _state(duration=300, range=[0, 299], frames=old[:299] + ["x"]),
                                 run=m.render)
    assert ("split", [270]) in m.calls
    assert ("concat", [("old", 0, 270), ("new", 270, 300)]) in m.calls and stats["rerendered"] == 30


def test_rerender_falls_back_to_full(tmp_path: Path, monkeypatch, capsys):
    m = FakeMedia(monkeypatch)
    old = [f"h{i}" for i in range(300)]
    job = _job(tmp_path, m, old)
    # too much changed
    assert segments.rerender(tmp_path, "FilmX", job, _state(duration=300, range=[0, 299], frames=["n"] * 300), run=m.render) is None
    # canvas frames (None) everywhere: untrusted
    assert segments.rerender(tmp_path, "FilmX", job, _state(duration=300, range=[0, 299], frames=[None] * 300), run=m.render) is None
    # length changed
    assert segments.rerender(tmp_path, "FilmX", job, _state(duration=330, range=[0, 329], frames=old + ["x"] * 30), run=m.render) is None
    # the segment came out with other encoder settings: can't stream-copy it
    new = list(old)
    new[5] = "x"
    orig = m.render

    def other_encoder(root, cmd):
        orig(root, cmd)
        m.files[cmd[4]]["stream"] = {**m.stream, "extradata_hash": "SHA256:other"}
    assert segments.rerender(tmp_path, "FilmX", job, _state(duration=300, range=[0, 299], frames=new), run=other_encoder) is None
    assert "full render" in capsys.readouterr().out
    assert not (job / "raw.mp4").exists()


def test_save_state_forgets_stale_fingerprints(tmp_path: Path):
    segments.save_state(tmp_path, _state())
    assert json.loads((tmp_path / segments.STATE).read_text())["comp"] == "FilmX"
    segments.save_state(tmp_path, None)
    assert not (tmp_path / segments.STATE).exists()


def test_prev_video_prefers_current_render(tmp_path: Path):
    assert segments.prev_video(tmp_path) is None
    (tmp_path / "prev.mp4").write_bytes(b"x")
    assert segments.prev_video(tmp_path) == tmp_path / "prev.mp4"
    (tmp_path / "video.mp4").write_bytes(b"x")
    assert segments.prev_video(tmp_path) == tmp_path / "video.mp4"


@pytest.mark.parametrize("a,b,same", [({"extradata_hash": "1"}, {"extradata_hash": "1"}, True),
                                      ({"extradata_hash": "1"}, {"extradata_hash": "2"}, False)])
def test_same_codec(a, b, same):
    assert segments._same_codec(a, b) is same
