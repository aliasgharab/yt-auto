import json
from pathlib import Path

from yt_auto import heal, layout

W, H = 1920, 1080
FRAME = [0, 0, W, H]


def txt(t, b, i=0, c=FRAME, o=1, fs=40, k="svg <text>", p=-1, **kw):
    return {"t": t, "k": k, "b": b, "c": c, "fs": fs, "o": o, "i": i, "p": p, **kw}


def rep(frames: dict, w=W, h=H, every=12):
    return {"comp": "FilmX", "width": w, "height": h, "fps": 30, "every": every, "layout": frames}


def kinds(L, w=W, h=H):
    return sorted(p["kind"] for p in layout.frame_issues(L, w, h))


def test_text_inside_safe_area_is_clean():
    assert kinds({"texts": [txt("DAY 1", [200, 120, 160, 40])], "faces": [], "media": []}) == []


def test_cut_at_frame_edge_and_by_container():
    L = {"texts": [txt("$570,000,000", [1800, 500, 200, 60])]}
    (p,) = layout.frame_issues(L, W, H)
    assert p["kind"] == "cut" and "frame edge" in p["msg"] and "right 80 px" in p["msg"]
    L = {"texts": [txt("THE WAREHOUSE", [400, 500, 300, 60], c=[0, 0, 600, 1080])]}
    (p,) = layout.frame_issues(L, W, H)
    assert p["kind"] == "cut" and "container" in p["msg"]


def test_text_entirely_off_screen_is_ignored():
    assert kinds({"texts": [txt("gone", [2000, 500, 100, 40])]}) == []


def test_safe_area_overhang_warns_small_fails_big():
    small = layout.frame_issues({"texts": [txt("CODE", [80, 500, 100, 40])]}, W, H)
    big = layout.frame_issues({"texts": [txt("TEAM", [30, 500, 200, 40])]}, W, H)
    assert [(p["kind"], p["sev"]) for p in small] == [("safe", "warn")]
    assert [(p["kind"], p["sev"]) for p in big] == [("safe", "fail")]


def test_tall_short_safe_area_uses_shorts_margins():
    # 9:16: 360 px at the bottom belong to the Shorts UI
    p = layout.frame_issues({"texts": [txt("caption", [100, 1600, 600, 60], c=[0, 0, 1080, 1920])]}, 1080, 1920)
    assert [x["kind"] for x in p] == ["safe"] and "bottom" in p[0]["msg"]


def test_overlap_but_not_glow_copies_or_nested_text():
    a = txt("1 · A PULL REQUEST", [400, 400, 400, 50], i=0)
    b = txt("POSTMORTEM", [420, 410, 300, 50], i=1)
    assert kinds({"texts": [a, b]}) == ["overlap"]
    glow = txt("1 · A PULL REQUEST", [401, 401, 400, 50], i=1)   # the same text drawn twice (glow)
    assert kinds({"texts": [a, glow]}) == []
    child = txt("PULL", [500, 405, 100, 40], i=1, p=0)          # a <span> inside the first text
    assert kinds({"texts": [a, child]}) == []
    faint = txt("POSTMORTEM", [420, 410, 300, 50], i=1, o=0.35)  # fading out under a new label
    assert kinds({"texts": [a, faint]}) == []


def test_text_on_a_face():
    L = {"texts": [txt("A COMFORTING MYTH", [700, 120, 500, 50])],
         "faces": [{"kind": "hero", "b": [880, 90, 124, 124], "c": FRAME, "o": 1}]}
    (p,) = layout.frame_issues(L, W, H)
    assert p["kind"] == "face" and "hero" in p["msg"]


def test_fit_overflow_small_covered_and_cropped_footage():
    L = {"texts": [txt("NEIL ARMSTRONG", [300, 300, 400, 40], fit=[300, 300, 380, 40], fo=1, k="FitText"),
                   txt("v1.121.0", [600, 600, 100, 14], i=1, fs=12),
                   txt("10:41", [900, 200, 80, 50], i=2, cov=0.78, by="svg <rect>")],
         "media": [{"k": "video", "b": [-135, 0, 1350, 760], "c": [0, 620, 1080, 760], "o": 1}]}
    got = {p["kind"]: p for p in layout.frame_issues(L, 1080, 1920)}
    assert set(got) >= {"fit", "small", "covered", "crop"}
    assert got["small"]["sev"] == "fail" and got["covered"]["sev"] == "warn"


def test_check_groups_runs_and_needs_two_samples_to_fail():
    cut = {"texts": [txt("NPM", [1850, 200, 150, 120])]}
    r = layout.check(rep({"0": cut, "12": cut, "24": cut, "120": cut}))
    assert [(i["frames"], i["severity"], i["samples"]) for i in r] == [([0, 24], "fail", 3), ([120, 120], "warn", 1)]
    assert r[0]["seconds"] == [0.0, 0.8]


def test_counting_number_is_one_run_and_moving_text_only_warns():
    f = {str(k * 12): {"texts": [txt(f"{1000 + k * 37:,}", [500, 500, 120, 50], i=0),
                                 txt("VOTES", [520, 520, 100, 40], i=1)]} for k in range(3)}
    (o,) = layout.check(rep(f))
    assert o["kind"] == "overlap" and o["severity"] == "fail" and o["samples"] == 3
    belt = {str(k * 12): {"texts": [txt("@tanstack", [-100 + 30 * k, 800, 160, 40])]} for k in range(4)}
    (m,) = layout.check(rep(belt))
    assert m["kind"] == "cut" and m["severity"] == "warn" and "moving" in m["message"]


def test_lines_are_qa_and_heal_readable(tmp_path: Path):
    cut = {"texts": [txt("THE WAREHOUSE", [1700, 200, 300, 60])]}
    unsafe = {"texts": [txt("THE TANSTACK TEAM", [40, 150, 300, 40], i=1)]}
    issues = layout.check(rep({"960": cut, "972": cut, "3312": unsafe, "3324": unsafe}))
    lns = layout.lines(issues)
    assert lns[0].startswith("[fail] layout: frames 960-972 (32.0-32.4 s): text \"THE WAREHOUSE\"")
    assert "Fix:" in lns[0]
    assert heal.diagnose(qa_notes="\n".join(lns)) == "visual"
    assert heal.fail_lines("\n".join(lns), "visual").count("[fail]") == 2
    # QA: a safe-area overhang is a warning there; the cut stays a failure
    layout.save(tmp_path, rep({}), issues)
    qa = layout.qa_lines(tmp_path)
    assert [s for s, _ in qa] == ["fail", "warn"]
    assert layout.qa_lines(tmp_path / "nope") == []


def test_qa_lines_ok_when_clean(tmp_path: Path):
    layout.save(tmp_path, {"comp": "ShortCut", "layout": {"0": {}, "12": {}}, "every": 12}, [])
    assert layout.qa_lines(tmp_path) == [("ok", "layout check: no text problems on 2 sampled frames")]


def test_probe_command(tmp_path: Path):
    calls = []

    def run(cmd, cwd, **kw):
        calls.append((cmd, cwd))
        Path(cmd[cmd.index("--out") + 1]).write_text(json.dumps(rep({})))

        class R:
            returncode, stdout, stderr = 0, "probe FilmX: 1 frames", ""
        return R()

    out = layout.probe(tmp_path, "ShortCut", tmp_path / "p.json", props={"hook": "x"}, all_frames=True,
                       frames="0-99", run=run)
    cmd, cwd = calls[0]
    assert cmd[:4] == ["node", "scripts/probe.mjs", "--comp", "ShortCut"] and cwd == str(tmp_path)
    assert "--all" in cmd and cmd[cmd.index("--frames") + 1] == "0-99"
    assert json.loads(Path(cmd[cmd.index("--props") + 1]).read_text()) == {"hook": "x"}
    assert out["comp"] == "FilmX"
