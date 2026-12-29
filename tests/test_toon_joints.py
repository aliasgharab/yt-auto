import shutil
import subprocess
from pathlib import Path

import pytest

from yt_auto import agents, toon

ROOT = Path(__file__).resolve().parents[1]
FILM = ROOT / "film"


# ---------------------------------------------------------------- stamp_frames

def test_stamp_frames_matches_every_spelling_of_a_frame():
    frames = [(Path("frame_10.jpg"), 73.3), (Path("frame_1.jpg"), 3.0)]
    issues = [{"frame": n} for n in ("frame_10", "frame_10.jpg", "Frame_10.JPG", "frame_1")]
    agents.stamp_frames(issues, frames)
    assert [i["frame"] for i in issues] == [
        "frame_10.jpg @ 73.3s", "frame_10.jpg @ 73.3s", "frame_10.jpg @ 73.3s",
        "frame_1.jpg @ 3.0s",                      # frame_1 never matches frame_10 (or vice versa)
    ]


def test_stamp_frames_leaves_unknown_and_missing_frames_unchanged():
    issues = [{"frame": "frame_1"}, {"frame": "frame_99"}, {"frame": "poster"}, {}, {"frame": None}]
    agents.stamp_frames(issues, [(Path("frame_10.jpg"), 73.3)])
    assert issues == [{"frame": "frame_1"}, {"frame": "frame_99"}, {"frame": "poster"}, {}, {"frame": None}]


# ---------------------------------------------------------------- joints_check

def _joints_env(tmp_path, monkeypatch, fake_run):
    monkeypatch.setattr(toon, "film_root", lambda cfg: tmp_path)
    monkeypatch.setattr(toon.subprocess, "run", fake_run)


def test_joints_check_ok(tmp_path, monkeypatch):
    seen = {}

    def fake_run(cmd, **kw):
        seen.update(cmd=cmd, kw=kw)
        return subprocess.CompletedProcess(cmd, 0, stdout="scanning\nOK: no arm jumps (900 frames)\n", stderr="")

    _joints_env(tmp_path, monkeypatch, fake_run)
    assert toon.joints_check({}, "phreak") == (True, "OK: no arm jumps (900 frames)")
    assert seen["cmd"] == ["node", "scripts/toon_joints.mjs", "phreak"]
    assert seen["kw"]["cwd"] == str(tmp_path) and seen["kw"]["timeout"] == 300


def test_joints_check_flagged(tmp_path, monkeypatch):
    out = "arm-jump  hero armR frame 42 (1.40 s)  177 units in one frame\n\n1 arm jumps over 900 frames: ease them with arm()"
    _joints_env(tmp_path, monkeypatch, lambda cmd, **kw: subprocess.CompletedProcess(cmd, 1, stdout=out, stderr=""))
    ok, text = toon.joints_check({}, "phreak")
    assert ok is False and "arm jumps over" in text


def test_joints_check_could_not_run(tmp_path, monkeypatch):
    def fake_run(cmd, **kw):
        raise OSError("node missing")

    _joints_env(tmp_path, monkeypatch, fake_run)
    assert toon.joints_check({}, "phreak") == (None, "OSError: node missing")


# ---------------------------------------------------------------- repair_gave_up

@pytest.mark.parametrize("exc, want", [
    (toon.DirectorTimeout("toon repair", 60, "last tool: Bash"), True),
    (toon.DirectorFailed("usage limit", transient=True), True),
    (toon.DirectorFailed("broken build", transient=False), False),
    (RuntimeError("boom"), False),
])
def test_repair_gave_up(exc, want):
    assert toon.repair_gave_up(exc) is want


# ------------------------------------------------------------------ rig sweep

@pytest.mark.skipif(not shutil.which("node") or not (FILM / "node_modules" / "esbuild").exists(),
                    reason="needs node and film/node_modules/esbuild")
def test_rig_pose_blends_turn_smoothly():
    res = subprocess.run(["node", "scripts/toon_joints.mjs", "--rig"], cwd=FILM,
                         capture_output=True, text=True, timeout=300)
    assert res.returncode == 0, res.stdout + res.stderr
    assert "OK:" in res.stdout


@pytest.mark.skipif(not shutil.which("node") or not (FILM / "node_modules" / "esbuild").exists(),
                    reason="needs node and film/node_modules/esbuild")
def test_reference_short_has_no_arm_jumps():
    """New Shorts copy phreak's cast wiring: if its arms snap, theirs do too."""
    res = subprocess.run(["node", "scripts/toon_joints.mjs", "phreak"], cwd=FILM,
                         capture_output=True, text=True, timeout=300)
    assert res.returncode == 0, res.stdout + res.stderr
