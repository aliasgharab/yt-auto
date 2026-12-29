import ast
import importlib.util
import json
import os
from pathlib import Path

import pytest

from yt_auto import agents, heal, pipeline, toon, toon_kaggle, toon_modal

ROOT = Path(__file__).resolve().parents[1]


def _cfg(tmp_path, **extra):
    return {"_root": tmp_path, "output_dir": "out", "film": {"dir": "film"}, **extra}


# ---------------------------------------------------------------- script -> spec

def test_word_range_is_the_fixed_90_s_budget():
    cfg = {"formats": {"toon": {"words": [170, 230]}}}
    assert toon.word_range(cfg, {"length": "s45"}) == (170, 230)    # a retired arm falls back to the config budget
    assert toon.word_range(cfg, None) == (170, 230)
    assert toon.word_range({}, None) == (285, 305)    # ~90 s: the storyteller reads ~3.2-3.4 words/s
    assert toon.word_range(cfg, {"length": "s60"}) == (185, 215)    # the 60 s arm, config-independent
    assert toon.speech_range({"length": "s60"}) == (52.0, 68.0)
    assert toon.speech_range({"length": "s45"}) == toon.SPEECH_S
    assert toon.speech_range(None) == toon.SPEECH_S


def _load_qa_motion():
    path = ROOT / "film" / "scripts" / "qa_motion.py"
    spec = importlib.util.spec_from_file_location("qa_motion", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_shake_gate_measures_strength():
    import numpy as np

    qa = _load_qa_motion()
    n, f, zero = 1800, np.arange(1800, dtype=np.float64), np.zeros(1800)
    k = qa.W / 1080
    noise = np.sin(f * 0.71) * 0.6 + np.sin(f * 1.37) * 0.4      # the old kit's hand noise (3.4 + 6.5 Hz)

    def speed(px):                                              # px at 1080 wide -> measured px/frame
        return np.diff(px, prepend=px[0]) * k

    def typical(tx, ty=zero, rot=zero):
        return float(np.median(qa.shake(tx, ty, rot)))

    def worst(tx, ty=zero, rot=zero):
        return qa.worst_stretch(qa.shake(tx, ty, rot))

    hard = {name: t for name, _, t in qa.HARD}
    lim, lim2 = hard["camera shake px/frame"], hard["worst 2 s shake px/frame"]
    assert qa.SHAKE <= set(hard)
    assert typical(speed(10 * noise)) > lim                      # steady vibration fails, along any direction
    assert typical(speed(7 * noise), speed(7 * noise)) > lim
    assert typical(speed(7 * noise), -speed(7 * noise)) > lim
    assert typical(zero, rot=np.degrees(speed(10 * noise) / (qa.W / 2))) > lim
    assert typical(speed(1 * noise)) < 0.3 * lim                 # the same noise, faint: strength decides, not share
    moves = np.zeros(n)                                          # eased one-way moves of 300 px in 10 frames, plus cuts
    for i, s in enumerate(range(20, n - 30, 45)):
        moves[s:s + 10] += (1 if i % 2 else -1) * 60 * np.sin(np.pi * np.arange(10) / 9) ** 2 * k
        moves[s + 25] += 400 * k
    assert typical(moves) == 0.0 and worst(moves) < 0.1 * lim2
    for hz in (3, 4, 5, 6, 7, 7.5, 8):                           # no blind spot in the band
        assert typical(20 * k * np.sin(2 * np.pi * hz * f / 30 + 0.4)) > lim, hz
    burst = np.where((f >= 900) & (f < 990), 25 * np.sin(2 * np.pi * 4 * f / 30), 0)
    assert typical(speed(burst)) < lim and worst(speed(burst)) > lim2      # 3 s of hard shake in a calm video
    assert not qa.shake(np.ones(10), np.ones(10), np.ones(10)).any()       # too short to judge: no false fail


def test_advisory_qa_helpers():
    assert toon.title_flags("The Ancient Jar That Warned an Empire") == []
    assert toon.title_flags("The Science Behind Slot Machines")       # banned phrase + 5 words
    assert toon.title_flags("Why Does This Happen?")
    assert toon.title_flags("The Lottery Rule Nobody Read Except One Student")  # 8 words
    assert any("Every" in f for f in toon.title_flags("Every Memory Has a Price"))
    st = toon.speech_timing([{"s": 0.0, "e": 0.2}, {"s": 59.0, "e": 59.6}], 60.4)
    assert st == {"first_start_s": 0.0, "end_gap_s": 0.8}
    assert toon.speech_timing([], 60.0) is None
    assert toon.colour_means(bytes([255, 0, 0] * 4), 2, 2) == (255.0, 255.0)   # pure red: V=S=255
    assert toon.colour_means(bytes([0, 0, 0] * 4), 2, 2) == (0.0, 0.0)
    assert toon.colour_means(b"", 2, 2) is None


def test_title_uses_the_lever_style_then_best_then_any():
    sc = {"subject": "Toy whistle", "best_title": "nobody",
          "titles": {"that_did": "The Toy Whistle That Hacked a Phone Company", "nobody": "The Call Nobody Paid For",
                     "why_group": "  Why   Kids Whistled at Phones "}}
    assert toon.toon_title({**sc, "title_style": "that_did"}) == "The Toy Whistle That Hacked a Phone Company"
    assert toon.toon_title({**sc, "title_style": "why_group"}) == "Why Kids Whistled at Phones"
    assert toon.toon_title({**sc, "title_style": "breaks_rule"}) == "The Call Nobody Paid For"   # missing -> best
    assert toon.toon_title({**sc, "title_style": None, "best_title": "doesnt_work"}) == "The Toy Whistle That Hacked a Phone Company"
    assert toon.toon_title({"subject": "Just a subject", "titles": {}}) == "Just a subject"
    assert len(toon.toon_title({"titles": {"nobody": "x" * 300}, "best_title": "nobody"})) == 100


def test_clean_slug_is_a_safe_function_name_and_unique():
    assert toon.clean_slug("Press-Your-Luck!", set()) == "pressyourluck"
    assert toon.clean_slug("2600hz", set()) == "toon2600hz"
    assert toon.clean_slug("whistle", {"whistle"}) == "whistle2"
    assert toon.clean_slug("whistle", {"whistle", "whistle2"}) == "whistle3"
    assert toon.clean_slug("class", set()) == "class2"            # a Python keyword can't be a toon_sounds function
    assert toon.clean_slug("x" * 40, set()) == "x" * 20


def test_taken_slugs_include_folders_and_sound_functions(tmp_path):
    film = tmp_path / "film"
    (film / "src/toons/phreak").mkdir(parents=True)
    (film / "src/films/enigma").mkdir(parents=True)
    (film / "scripts").mkdir()
    (film / "scripts/toon_sounds.py").write_text("def whistle():\n    pass\ndef chime(x):\n    pass\n")
    taken = toon.taken_slugs(_cfg(tmp_path))
    assert {"phreak", "enigma", "whistle", "chime"} <= taken


def test_caption_merges_keep_only_phrases_the_narration_says():
    sc = {"lines": [{"text": "A call overseas could cost twelve dollars."},
                    {"text": "It hit twenty-six hundred, exactly."}],
          "numbers": [{"spoken": "Twelve dollars", "shown": "$12"}, {"spoken": "twenty-six hundred", "shown": "2600"},
                      {"spoken": "a hundred and fifty bucks", "shown": "$150"},           # not in the narration
                      {"spoken": "twelve dollars", "shown": "twelve dollars"},             # shows nothing new
                      {"spoken": "twenty-six hundred", "shown": "2600 hertz exactly"}]}    # too long for a caption
    assert toon.caption_merges(sc) == {"twelve dollars": "$12", "twenty-six hundred": "2600"}


def test_narration_spec_for_toon_voice():
    sc = {"lines": [{"text": "This  guy blows a whistle.", "beat": "hook"}, {"text": "Then, a click."}],
          "numbers": []}
    spec = toon.narration_spec(sc)
    assert spec["voice"]["ref"] == "tools/voice/refs/storyteller.wav"
    assert spec["lines"] == [{"text": "This guy blows a whistle.", "pause": toon.PAUSE}, {"text": "Then, a click.", "pause": toon.PAUSE}]
    assert spec["captions"] == {"merge": {}}


def test_numbered_lines_carry_frames_and_staging():
    timings = {"lines": [{"text": "Hook line.", "startFrame": 0, "endFrame": 75}]}
    sc = {"lines": [{"text": "Hook line.", "beat": "hook", "action": "blows whistle", "reaction": "", "camera": "push_in"}]}
    out = toon.numbered(timings, sc)
    assert out.startswith(" 1. [0-75] (hook) Hook line.") and "action: blows whistle" in out and "reaction: -" in out


def test_finish_script_sets_slug_title_and_description():
    sc = {"slug": "Phreak", "subject": "s", "summary": "A toy whistle beat the phone company.",
          "titles": {"nobody": "The Call Nobody Paid For"}, "best_title": "nobody",
          "sources": [{"title": "Blue box", "url": "https://en.wikipedia.org/wiki/Blue_box"}], "hashtags": ["phreaking"]}
    out = toon.finish_script(sc, {"title_style": "that_did"}, {"phreak"})
    assert out["slug"] == "phreak2" and out["title"] == "The Call Nobody Paid For" and out["title_style"] == "that_did"
    assert "Sources:\n• Blue box: https://en.wikipedia.org/wiki/Blue_box" in out["description"] and "#phreaking" in out["description"]


def test_schema_matches_the_writer_prompt():
    prompt = (ROOT / "src/yt_auto/prompts/toon_writer.md").read_text()
    for key in toon.TOON_SCHEMA["required"]:
        if key not in ("best_title",):
            assert key in prompt, key
    assert set(toon.TOON_SCHEMA["properties"]["titles"]["required"]) == set(toon.TITLE_STYLES)


def test_director_prompt_names_the_files_the_checks_need():
    p = (ROOT / "src/yt_auto/prompts/toon_director.md").read_text()
    for needle in ("src/toons/$slug/", "story.ts", "camAt(f)", "heads(f)", "DURATION", "thumb?: boolean", "toon_sounds.py",
                   "TOONS (yt-auto's toon builder", "film.json", "--gl=$gl", "$minutes", "$proxies"):
        assert needle in p, needle
    marker = (ROOT / "film/src/Root.tsx").read_text()
    assert "{/* TOONS (yt-auto's toon builder" in marker


# ---------------------------------------------------------------- render + fallbacks

def test_fallback_gl_never_uses_a_gpu_mode_off_the_runner():
    assert toon.fallback_gl({}, {}) == "swangle"                                          # the laptop
    assert toon.fallback_gl({"toon": {"fallback_gl": "angle-egl"}}, {}) == "swangle"      # even if asked
    assert toon.fallback_gl({}, {"GITHUB_ACTIONS": "true"}) == "angle-egl"               # GPU-less runner: llvmpipe
    assert toon.fallback_gl({"toon": {"fallback_gl": "swangle"}}, {"GITHUB_ACTIONS": "true"}) == "swangle"


def test_concurrency():
    assert toon.concurrency({}, 12) == 8 and toon.concurrency({}, 4) == 4
    assert toon.concurrency({"toon": {"concurrency": 3}}, 12) == 3


def test_bundle_public_keeps_only_this_shorts_audio(tmp_path):
    pub = tmp_path / "public"
    for f in ("voice/mine.wav", "voice/mine.json", "voice/other.wav", "voice/other.json", "sfx/mine_bed.wav",
              "sfx/other_bed.wav", "cuts/clip.mp4", "thumbs/a.png", "fonts/x.ttf"):
        (pub / f).parent.mkdir(parents=True, exist_ok=True)
        (pub / f).write_text("x")
    out = toon.bundle_public(tmp_path, "mine", tmp_path / "b")
    got = sorted(str(p.relative_to(out)) for p in out.rglob("*") if p.is_file())
    assert got == ["fonts/x.ttf", "sfx/mine_bed.wav", "voice/mine.json", "voice/mine.wav", "voice/other.json"]


@pytest.fixture
def render_env(tmp_path, monkeypatch):
    film = tmp_path / "film"
    film.mkdir()
    (film / "package.json").write_text(json.dumps({"dependencies": {"remotion": "4.0.545", "react": "19.3.1"}}))
    job = tmp_path / "job"
    job.mkdir()
    calls = []
    monkeypatch.setattr(toon, "stage_bundle", lambda cfg, slug, job: (job / "bundle").mkdir(exist_ok=True) or job / "bundle")
    monkeypatch.setattr(toon, "_run", lambda cmd, cwd, timeout, env=None, what="": calls.append([str(c) for c in cmd]) or "")
    return _cfg(tmp_path), job, calls


def test_render_falls_back_to_this_machine_when_kaggle_fails(render_env, monkeypatch):
    cfg, job, calls = render_env
    monkeypatch.delenv("GITHUB_ACTIONS", raising=False)
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))

    def boom(*a, **k):
        raise toon_kaggle.KaggleError("quota used up")
    monkeypatch.setattr(toon_kaggle, "render", boom)
    toon.stage_render(cfg, {"slug": "phreak"}, job)
    cmd = calls[-1]
    assert cmd[:3] == ["npx", "remotion", "render"] and "ToonPhreak" in cmd and "--gl=swangle" in cmd
    assert json.loads((job / "build.json").read_text())["render"]["where"] == "local-cpu"


def test_render_on_the_runner_without_kaggle_uses_llvmpipe(render_env, monkeypatch):
    cfg, job, calls = render_env
    monkeypatch.setenv("GITHUB_ACTIONS", "true")
    monkeypatch.setattr(toon_kaggle, "available", lambda: (False, "no Kaggle token"))
    toon.stage_render(cfg, {"slug": "phreak"}, job)
    assert "--gl=angle-egl" in calls[-1]
    assert json.loads((job / "build.json").read_text())["render"] == {**json.loads((job / "build.json").read_text())["render"],
                                                                        "where": "github-runner", "gl": "angle-egl"}


def test_render_on_kaggle_records_the_t4(render_env, monkeypatch):
    cfg, job, calls = render_env
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))
    seen = {}

    def fake(slug, comp, bundle, out, work, **kw):
        seen.update(slug=slug, comp=comp, **kw)
        return {"renderer": ["ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)"], "_minutes": 7.6}
    monkeypatch.setattr(toon_kaggle, "render", fake)
    toon.stage_render(cfg, {"slug": "phreak"}, job)
    assert not calls and seen["comp"] == "ToonPhreak" and seen["remotion"] == "4.0.545"
    info = json.loads((job / "build.json").read_text())["render"]
    assert info["where"] == "kaggle-t4" and "Tesla T4" in info["renderer"][0]


def test_voice_falls_back_to_the_cpu_and_skips_when_cached(tmp_path, monkeypatch):
    cfg = {**_cfg(tmp_path), "toon": {"takes": 2, "retake_rounds": 1}}     # the CPU voices ONE take per line
    film = tmp_path / "film"
    (film / "public/voice").mkdir(parents=True)
    job = tmp_path / "job"
    job.mkdir()
    sc = {"slug": "demo", "lines": [{"text": "One line."}], "numbers": []}
    calls = []

    def fake_run(cmd, cwd, timeout, env=None, what=""):
        calls.append([str(c) for c in cmd])
        for ext, body in (("wav", "x"), ("json", json.dumps({"duration": 1.0, "lines": []})), ("words.json", "[]")):
            (film / "public/voice" / f"demo.{ext}").write_text(body)
        return ""
    monkeypatch.setattr(toon, "_run", fake_run)
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))

    def boom(*a, **k):
        raise toon_kaggle.KaggleError("kernel error")
    monkeypatch.setattr(toon_kaggle, "voice", boom)
    assert toon.stage_voice(cfg, sc, job)["duration"] == 1.0
    assert calls[0][1:] == ["scripts/toon_voice.py", "demo", "--takes", "1", "--retake-rounds", "1"]
    assert json.loads((film / "narration/demo.json").read_text()) == toon.narration_spec(sc)
    assert json.loads((job / "build.json").read_text())["voice"]["where"] == "cpu"
    toon.stage_voice(cfg, sc, job)          # same lines, files present -> no second run
    assert len(calls) == 1


T4 = ["ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)"]


def test_render_tries_modal_then_kaggle(render_env, monkeypatch):
    cfg, job, calls = render_env
    cfg["toon"] = {"modal": {"voice": True, "render": True}}   # off by default
    order = []
    monkeypatch.setattr(toon_modal, "available", lambda *a, **k: (True, "ok"))
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))

    def modal_boom(*a, **k):
        order.append("modal")
        raise toon_modal.ModalError("spend limit")

    def kaggle_ok(*a, **k):
        order.append("kaggle")
        return {"renderer": T4, "_minutes": 7}
    monkeypatch.setattr(toon_modal, "render", modal_boom)
    monkeypatch.setattr(toon_kaggle, "render", kaggle_ok)
    toon.stage_render(cfg, {"slug": "phreak"}, job)
    assert order == ["modal", "kaggle"] and not calls
    assert json.loads((job / "build.json").read_text())["render"]["where"] == "kaggle-t4"


def test_render_on_modal_skips_kaggle(render_env, monkeypatch):
    cfg, job, calls = render_env
    cfg["toon"] = {"modal": {"voice": True, "render": True}}   # off by default
    monkeypatch.setattr(toon_modal, "available", lambda *a, **k: (True, "ok"))
    monkeypatch.setattr(toon_modal, "render", lambda *a, **k: {"renderer": T4, "_minutes": 6})
    monkeypatch.setattr(toon_kaggle, "render", lambda *a, **k: pytest.fail("Kaggle must not run after Modal succeeded"))
    toon.stage_render(cfg, {"slug": "phreak"}, job)
    assert not calls and json.loads((job / "build.json").read_text())["render"]["where"] == "modal-t4"


def test_voice_on_modal(tmp_path, monkeypatch):
    cfg = _cfg(tmp_path)
    cfg["toon"] = {"modal": {"voice": True, "render": True}}   # off by default
    (tmp_path / "film/public/voice").mkdir(parents=True)
    job = tmp_path / "job"
    job.mkdir()
    sc = {"slug": "demo", "lines": [{"text": "One line."}], "numbers": []}

    def fake_voice(slug, narr, ref, root, vdir, work, **kw):
        for ext, body in (("wav", "x"), ("json", json.dumps({"duration": 2.0, "lines": []})), ("words.json", "[]")):
            (vdir / f"demo.{ext}").write_text(body)
        return {"_minutes": 3}
    monkeypatch.setattr(toon_modal, "available", lambda *a, **k: (True, "ok"))
    monkeypatch.setattr(toon_modal, "voice", fake_voice)
    monkeypatch.setattr(toon_kaggle, "voice", lambda *a, **k: pytest.fail("Kaggle must not run after Modal succeeded"))
    monkeypatch.setattr(toon, "_run", lambda *a, **k: pytest.fail("no CPU voice after Modal succeeded"))
    assert toon.stage_voice(cfg, sc, job)["duration"] == 2.0
    assert json.loads((job / "build.json").read_text())["voice"]["where"] == "modal-t4"


# ---------------------------------------------------------------- Kaggle job specs

def test_kernel_and_dataset_are_private_t4_jobs():
    km = toon_kaggle.kernel_meta("me", "render")
    assert km["is_private"] is True and km["enable_gpu"] is True and km["machine_shape"] == "NvidiaTeslaT4"
    assert km["dataset_sources"] == ["me/yt-auto-toon-render-in"] and km["id"] == "me/yt-auto-toon-render"
    assert toon_kaggle.dataset_meta("me", "voice")["id"] == "me/yt-auto-toon-voice-in"
    with pytest.raises(ValueError):
        toon_kaggle.kernel_meta("me", "train")


def test_job_script_bakes_in_job_and_nonce():
    src = toon_kaggle.job_script("voice", "abc123")
    assert 'JOB = "voice"' in src and 'NONCE = "abc123"' in src and "__NONCE__" not in src
    ast.parse(src)
    with pytest.raises(toon_kaggle.KaggleError):
        toon_kaggle.job_script("voice", "n", template="print('no placeholders')")


@pytest.mark.parametrize("text,want", [
    ('me/yt-auto-toon-render has status "KernelWorkerStatus.COMPLETE"', "complete"),
    ('me/k has status "KernelWorkerStatus.RUNNING"', "running"),
    ('me/k has status "KernelWorkerStatus.QUEUED"', "queued"),
    ('me/k has status "KernelWorkerStatus.ERROR"', "error"),
    ('me/k has status "KernelWorkerStatus.CANCEL_ACKNOWLEDGED"', "cancelled"),
    ("", "unknown"),
])
def test_parse_status(text, want):
    assert toon_kaggle.parse_status(text) == want


def test_renderers_must_all_be_the_t4():
    t4 = "ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)"
    log = f"[browser] GL_RENDERER={t4}\nnoise\n{{\"data\": \"GL_RENDERER={t4}\\n\"}}"
    assert toon_kaggle.renderers(log) == [t4]
    assert toon_kaggle.on_t4([t4])
    assert not toon_kaggle.on_t4([])
    assert not toon_kaggle.on_t4(["ANGLE (Mesa, llvmpipe (LLVM 15.0.7, 256 bits), OpenGL ES 3.2)"])
    assert not toon_kaggle.on_t4([t4, "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)"])


def test_check_results_rejects_other_runs_and_failures():
    assert toon_kaggle.check_results(None, "n") == "no results.json in the kernel output"
    assert "another run" in toon_kaggle.check_results({"nonce": "old", "ok": True}, "n")
    assert toon_kaggle.check_results({"nonce": "n", "ok": False, "error": "no T4"}, "n") == "no T4"
    assert toon_kaggle.check_results({"nonce": "n", "ok": True}, "n") is None


def test_kaggle_credentials(tmp_path):
    assert toon_kaggle.user({"KAGGLE_USERNAME": "ci"}, tmp_path) == "ci"
    assert toon_kaggle.user({"KAGGLE_USER": "a", "KAGGLE_USERNAME": "b"}, tmp_path) == "a"
    (tmp_path / ".kaggle").mkdir()
    (tmp_path / ".kaggle/kaggle.json").write_text(json.dumps({"username": "kid", "key": "k"}))
    assert toon_kaggle.user({}, tmp_path) == "kid"
    assert toon_kaggle.has_token({}, tmp_path)
    assert not toon_kaggle.has_token({}, tmp_path / "nowhere")
    ok, why = toon_kaggle.available({"KAGGLE": "/bin/true"}, tmp_path / "nowhere")
    assert not ok and "token" in why
    assert toon_kaggle.available({"KAGGLE": "/bin/true"}, tmp_path) == (True, "ok")


def test_kernel_script_parses_and_has_placeholders():
    src = (ROOT / "tools/kaggle/toon_job.py").read_text()
    ast.parse(src)
    assert '"__JOB__"' in src and '"__NONCE__"' in src and "--gl=angle-egl" in src and "GL_RENDERER=" in src


def test_toon_voice_refuses_cuda_outside_kaggle(monkeypatch):
    spec = importlib.util.spec_from_file_location("toon_voice", ROOT / "film/scripts/toon_voice.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    monkeypatch.setenv("TOON_VOICE_DEVICE", "cpu")
    assert mod.synth_device() == "cpu"
    monkeypatch.setenv("TOON_VOICE_DEVICE", "cuda")
    if not Path("/kaggle/working").is_dir():
        with pytest.raises(SystemExit):
            mod.synth_device()


# ---------------------------------------------------------------- QA + pipeline wiring

def test_qa_checks_fail_on_motion_faces_and_loudness(tmp_path, monkeypatch):
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_bytes(b"x")
    (job / "script.json").write_text(json.dumps({"slug": "demo"}))
    (job / "metadata.json").write_text(json.dumps({"title": "The Call Nobody Paid For", "speech_coverage": 0.97,
                                                   "description": "x\n\nSources:\n• A: https://a.org"}))
    monkeypatch.setattr(agents, "ebur_loudness", lambda v: (-17.2, -3.0, 1.6))
    monkeypatch.setattr(toon, "colour_stats", lambda v: None)
    monkeypatch.setattr(agents, "black_gaps", lambda v, d: [])
    monkeypatch.setattr(toon, "motion_gate", lambda cfg, v, j: {"passed": False, "fails": ["avg moving area %"],
                                                                "values": {"avg moving area %": 26.6}})
    monkeypatch.setattr(toon, "faces_check", lambda cfg, slug: (False, "caption  hero frames 10-40\n\n1 problem ranges"))
    res = []
    toon.qa_checks(_cfg(tmp_path), job, lambda sev, msg: res.append((sev, msg)), {"duration_s": 55})
    fails = [m for s, m in res if s == "fail"]
    assert any("loudness -17.2" in m for m in fails)
    assert any(m.startswith("motion gate FAIL: avg moving area % 26.60") for m in fails)
    assert any(m.startswith("face check:") for m in fails)
    notes = "\n".join(f"[{s}] {m}" for s, m in res if s != "ok")
    assert heal.diagnose(qa_notes="\n".join(ln for ln in notes.splitlines() if "loudness" not in ln)) == "visual"
    assert "motion gate" in heal.fail_lines(notes, "visual") and "face check" in heal.fail_lines(notes, "visual")
    assert ("ok", "1 checked source(s) credited") in res and ("ok", "Whisper heard 97% of the narration") in res


def test_hard_cuts_are_located_and_get_their_own_advice(tmp_path, monkeypatch):
    np = pytest.importorskip("numpy")
    qa = _load_qa_motion()
    dark, light = np.full((64, 36, 3), 20, np.uint8), np.full((64, 36, 3), 220, np.uint8)
    fade = [(dark + (light.astype(int) - dark) * k // 14).astype(np.uint8) for k in range(1, 14)]
    video = np.stack([dark] * 40 + [light] * 40 + fade[::-1] + [dark] * 40)
    monkeypatch.setattr(qa.subprocess, "run", lambda *a, **k: type("R", (), {"stdout": video.tobytes()}))
    ev = qa.composition_events("x")
    assert [f for kind, f in ev if kind == "cut"] == [40]      # the first frame of the new set; the fade is no cut

    advice = toon.cut_advice([84, 467])
    assert "2.8s (frame 84), 15.6s (frame 467)" in advice
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_bytes(b"x")
    monkeypatch.setattr(agents, "ebur_loudness", lambda v: (-14.0, -3.4, 1.6))
    monkeypatch.setattr(toon, "colour_stats", lambda v: None)
    monkeypatch.setattr(agents, "black_gaps", lambda v, d: [])
    monkeypatch.setattr(toon, "motion_gate", lambda cfg, v, j: {"passed": False, "fails": ["hard cuts"],
                                                                "values": {"hard cuts": 4}, "cut_frames": [84, 467]})
    res = []
    toon.qa_checks(_cfg(tmp_path), job, lambda sev, msg: res.append((sev, msg)), {"duration_s": 55})
    gate = next(m for _, m in res if m.startswith("motion gate FAIL"))
    assert "frame 467" in gate and "story actions" not in gate
    assert heal.fail_lines(f"[fail] {gate}", "visual")


def test_repair_makes_the_missing_music_bed_first(tmp_path, monkeypatch):
    film = tmp_path / "film"
    _scene_tree(film)
    order = []
    _repair_env(monkeypatch, film, lambda *a, **k: order.append("session"))
    monkeypatch.setattr(toon, "stage_sounds", lambda cfg, slug: order.append(f"sounds {slug}"))
    toon.stage_repair({}, {"slug": "abc"}, "x")
    (film / "public/sfx").mkdir(parents=True, exist_ok=True)
    (film / "public/sfx/abc_bed.wav").write_text("w")
    toon.stage_repair({}, {"slug": "abc"}, "x")
    assert order == ["sounds abc", "session", "session"]


def test_qa_checks_pass(tmp_path, monkeypatch):
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_bytes(b"x")
    (job / "thumbnail.jpg").write_bytes(b"x")
    (job / "script.json").write_text(json.dumps({"slug": "demo"}))
    (job / "metadata.json").write_text(json.dumps({"title": "T", "speech_coverage": 0.99, "description": "• A: https://a.org"}))
    monkeypatch.setattr(agents, "ebur_loudness", lambda v: (-14.0, -3.4, 1.6))
    monkeypatch.setattr(toon, "colour_stats", lambda v: None)
    monkeypatch.setattr(agents, "black_gaps", lambda v, d: [])
    monkeypatch.setattr(toon, "motion_gate", lambda cfg, v, j: {"passed": True, "fails": [], "values": {"avg moving area %": 36.8}})
    monkeypatch.setattr(toon, "faces_check", lambda cfg, slug: (True, "OK"))
    monkeypatch.setattr(toon, "joints_check", lambda cfg, slug: (True, "OK"))
    monkeypatch.setattr(toon, "camera_check", lambda cfg, slug: (True, "OK"))
    res = []
    toon.qa_checks(_cfg(tmp_path), job, lambda sev, msg: res.append((sev, msg)), {"duration_s": 55})
    assert [m for s, m in res if s != "ok"] == []


def test_pipeline_knows_the_toon_format():
    assert pipeline.builder_for("toon") is toon.build_toon
    assert pipeline.repairer_for("toon") is toon.repair_toon
    assert pipeline.youtube_url("abc", "toon") == "https://youtube.com/shorts/abc"
    assert pipeline._film_slug(Path("out/20261209-phreak-toon")) == "phreak"
    assert pipeline.LABELS["toon"] == "Toon Short"
    assert pipeline._healable({"default_format": "film"}, {"Format": "toon"})


def test_config_has_the_toon_format_and_levers():
    from yt_auto import learn
    from yt_auto.config import load_config
    cfg = load_config()
    assert cfg["formats"]["toon"]["size"] == [1080, 1920]
    lv = learn.levers_for(cfg, "toon")
    assert set(lv["title_style"]) == set(toon.TITLE_STYLES)
    assert set(lv["hook_style"]) == {"action", "paradox", "you", "rule"}
    assert set(lv["length"]) == {"s60", "s90"}         # 60 s vs 90 s experiment arm (2026-12-17)
    assert cfg["formats"]["toon"]["words"] == [285, 305]
    assert cfg["toon"]["kaggle"]["queue_timeout_min"] == 10
    assert cfg["toon"]["director_model"] == "sonnet" and cfg["toon"]["writer_model"] == "sonnet"
    assert cfg["publish"]["slots_by_format"]["toon"]


# ---------------------------------------------------------------- search-first metadata

def test_hashtags_are_topic_tags_only():
    assert toon.clean_hashtags(["#Lottery", "fyp", "ForYou", "#viral", "true story", "lottery", "CashWinFall", "x",
                                "mathhack", "heist", "loophole", "more"]) == \
        ["Lottery", "truestory", "CashWinFall", "mathhack", "heist", "loophole"]


def test_phrases_caption_and_social_meta():
    sc = {"search_phrases": [{"phrase": " how did mit students beat the lottery ", "intent": "informational"},
                             {"phrase": "cash winfall loophole", "intent": "problem-solving"}, "old style string"],
          "captions": {"curiosity": "Lottery tickets that paid more than they cost? Would you have spotted it?",
                       "direct": "MIT students beat a lottery with math. Save this.", "relatable": "x"},
          "best_caption": "direct", "hashtags": ["lottery", "fyp", "truestory", "cashwinfall"]}
    assert toon.phrases(sc) == ["how did mit students beat the lottery", "cash winfall loophole", "old style string"]
    assert toon.best_caption(sc) == "MIT students beat a lottery with math. Save this."
    assert toon.best_caption({**sc, "best_caption": "missing"}).startswith("Lottery tickets")
    assert toon.social_meta(sc) == {"caption": "MIT students beat a lottery with math. Save this.",
                                    "hashtags": ["lottery", "truestory", "cashwinfall"]}


def test_description_leads_with_the_main_search_phrase():
    sc = {"summary": "Students found weeks when a state lottery paid out more than it took in.",
          "search_phrases": [{"phrase": "mit students lottery", "intent": "informational"}],
          "sources": [{"title": "Cash WinFall", "url": "https://en.wikipedia.org/wiki/Cash_WinFall"}],
          "hashtags": ["lottery", "viral", "truestory"]}
    d = toon.describe(sc)
    assert "mit students lottery" in d.split("\n\n")[0].lower()
    assert d.split("\n\n")[-1] == "#lottery #truestory"


def test_writer_prompt_and_schema_carry_the_search_first_fields():
    prompt = (ROOT / "src/yt_auto/prompts/toon_writer.md").read_text()
    for needle in ("search_phrases", "informational", "captions", "best_caption", "hook_text", "#fyp", "Evidence only",
                   "SEED"):
        assert needle in prompt, needle
    props = toon.TOON_SCHEMA["properties"]
    assert props["search_phrases"]["minItems"] == 5 and props["search_phrases"]["maxItems"] == 8
    assert props["hashtags"]["minItems"] == 4 and props["hashtags"]["maxItems"] == 6
    assert set(props["captions"]["required"]) == {"curiosity", "direct", "relatable"}
    assert "$hook_text" in (ROOT / "src/yt_auto/prompts/toon_director.md").read_text()


# ---------------------------------------------------------------- the story gate + length guard

def _sc(**kw):
    return {"slug": "rolldown", "subject": "Cash WinFall", "title": "T", "summary": "s", "levers": {},
            "lines": [{"text": "one two three", "beat": "hook"}], **kw}


def test_story_reject_raises_and_is_never_retried(monkeypatch):
    monkeypatch.setattr(toon, "story_check", lambda cfg, sc, topic="": {"verdict": "reject", "reason": "people died", "issues": []})
    with pytest.raises(toon.StoryRejected) as e:
        toon.gate_script({}, _sc(), "The Therac-25", [], "", [], {})
    assert e.value.reject_reason == "people died" and not heal.is_transient(e.value)
    assert not heal.is_transient(toon.StoryRejected("servers timed out for hours"))   # the reason text can't make it transient


def test_story_fix_rewrites_then_passes(monkeypatch):
    verdicts = iter([{"verdict": "fix", "reason": "explainer", "issues": ["reads like an explainer"]},
                     {"verdict": "pass", "reason": "ok", "issues": []}])
    monkeypatch.setattr(toon, "story_check", lambda cfg, sc, topic="": next(verdicts))
    monkeypatch.setattr(toon, "precheck_script", lambda cfg, sc: [])
    fb = []
    monkeypatch.setattr(toon, "write_script", lambda cfg, topic, past, g, f, lev, **k: fb.append(f[-1]) or _sc(slug="other"))
    out = toon.gate_script({}, _sc(), "t", [], "", [], {})
    assert out["slug"] == "rolldown" and out["story_check"]["verdict"] == "pass"
    assert "STORY RULE: reads like an explainer" in fb[0]


def test_minor_story_issues_left_after_rewrites_do_not_block_the_build(monkeypatch):
    # owner 2026-12-20: small slips (e.g. Press Your Luck "flawless start") must not fail the video
    monkeypatch.setattr(toon, "story_check", lambda cfg, sc, topic="": {"verdict": "fix", "reason": "small detail", "issues": ["x"]})
    monkeypatch.setattr(toon, "precheck_script", lambda cfg, sc: [])
    calls = []
    monkeypatch.setattr(toon, "write_script", lambda *a, **k: calls.append(1) or _sc())
    out = toon.gate_script({}, _sc(), "t", [], "", [], {}, rewrites=2)
    assert len(calls) == 2                                                    # it still tries to fix them first
    assert out["story_check"] == {"verdict": "fix", "reason": "small detail", "issues": ["x"]}


def test_story_qa_warns_on_minor_issues_and_fails_on_reject(monkeypatch):
    monkeypatch.setattr(toon, "story_check", lambda cfg, sc, topic="": {"verdict": "fix", "reason": "invented detail", "issues": ["a"]})
    lines = toon.story_qa({}, _sc())
    assert [s for s, _ in lines] == ["warn", "warn"] and lines[0][1].startswith("script: story rule broken")

    monkeypatch.setattr(toon, "story_check", lambda cfg, sc, topic="": {"verdict": "reject", "reason": "people died", "issues": ["b"]})
    lines = toon.story_qa({}, _sc())
    assert lines[0][0] == "fail"
    notes = "\n".join(f"[{s}] {m}" for s, m in lines)
    assert heal.diagnose(qa_notes=notes) == "script"

    def boom(*a, **k):
        raise RuntimeError("claude down")
    monkeypatch.setattr(toon, "story_check", boom)
    assert toon.story_qa({}, _sc())[0][0] == "fail"                                       # never checked: fail
    assert toon.story_qa({}, _sc(story_check={"verdict": "pass"}))[0][0] == "warn"        # passed at build time
    assert toon.story_qa({}, _sc(story_check={"verdict": "fix"}))[0][0] == "warn"         # accepted minor issues


def test_produce_closes_a_rejected_story_as_rejected(cfg, fake_notion):
    nc = fake_notion([{"Title": "The Therac-25", "Topic": "The Therac-25", "Status": "Idea", "Format": "toon"}])

    def build(cfg_, topic, job, **kw):
        raise toon.StoryRejected("a tragedy where patients died can't carry a joke every ten seconds")
    res = pipeline.produce(cfg, nc, nc.rows[0], "", [], build=build, sleep=lambda s: None)
    assert res["Status"] == "Rejected" and nc.rows[0]["Status"] == "Rejected"
    assert nc.rows[0]["QA Notes"].startswith("Rejected by the story check: a tragedy")


def test_word_target():
    assert toon.word_target(232, 72.2) == 285          # aims at ~89 s of narration
    assert toon.word_target(300, 100.0) == 265


def test_fit_length_rewrites_twice_then_gives_up(tmp_path, monkeypatch):
    job = tmp_path / "job"
    job.mkdir()
    cfg = {"_root": tmp_path, "film": {"dir": "film"}}
    scenes = tmp_path / "film/src/toons/rolldown"
    scenes.mkdir(parents=True)
    (scenes / "film.json").write_text("{}")   # stale scenes from the old lines: a rewrite must drop them
    sc = _sc(lines=[{"text": " ".join(["w"] * 232)}])
    durations = iter([88.0, 71.0, 70.0])   # rewrite 1 lands (88), rewrite 2 misses (71), rewrite 3 still misses (70)
    monkeypatch.setattr(toon, "write_script", lambda *a, **k: _sc(slug="x"))
    monkeypatch.setattr(toon, "gate_script", lambda cfg, s, *a, **k: s)
    monkeypatch.setattr(toon, "check_sources", lambda s: s)
    monkeypatch.setattr(toon, "describe", lambda s: "d")
    monkeypatch.setattr(toon, "stage_voice", lambda cfg, s, j: {"duration": next(durations), "lines": []})
    new, tm = toon.fit_length(cfg, sc, job, {"duration": 72.2, "lines": []})
    assert tm["duration"] == 88.0 and new["slug"] == "rolldown"
    assert json.loads((job / "script.json").read_text())["slug"] == "rolldown"
    assert not scenes.exists()   # M2: fit_length rewrite clears scenes, like repair_toon does
    with pytest.raises(RuntimeError, match="even after a rewrite"):
        toon.fit_length(cfg, sc, job, {"duration": 72.2, "lines": []})
    assert toon.fit_length(cfg, sc, job, {"duration": 90.0, "lines": []})[1]["duration"] == 90.0


def test_a_length_rewrite_keeps_its_word_budget_through_the_story_check(tmp_path, monkeypatch):
    job = tmp_path / "job"
    job.mkdir()
    cfg = {"_root": tmp_path, "film": {"dir": "film"}}
    asked, verdicts = [], iter(["fix", "pass"])

    def write(cfg, topic, past, guidance="", feedback=None, levers=None, words=None):
        asked.append((words, any("LENGTH:" in f for f in feedback)))
        return _sc(slug="x")
    monkeypatch.setattr(toon, "write_script", write)
    monkeypatch.setattr(toon, "story_check", lambda *a: {"verdict": next(verdicts), "reason": "r", "issues": ["i"]})
    monkeypatch.setattr(toon, "precheck_script", lambda *a: [])
    monkeypatch.setattr(toon, "check_sources", lambda s: s)
    monkeypatch.setattr(toon, "describe", lambda s: "d")
    monkeypatch.setattr(toon, "stage_voice", lambda *a: {"duration": 88.0, "lines": []})
    sc = _sc(lines=[{"text": " ".join(["w"] * 289)}])
    toon.fit_length(cfg, sc, job, {"duration": 98.0, "lines": []})
    want = toon.word_target(289, 98.0, want_s=88.5)
    assert asked == [((want - 5, want + 5), True)] * 2      # the length rewrite and the story-check rewrite after it


def test_fit_length_honours_the_s60_arm(tmp_path):
    job = tmp_path / "job"
    job.mkdir()
    cfg = {"_root": tmp_path, "film": {"dir": "film"}}
    sc = {**_sc(lines=[{"text": " ".join(["w"] * 200)}]), "levers": {"length": "s60"}}
    assert toon.fit_length(cfg, sc, job, {"duration": 60.0, "lines": []})[1]["duration"] == 60.0   # in s60 range, untouched


def test_unregister_drops_the_short_from_root(tmp_path):
    (tmp_path / "src").mkdir()
    (tmp_path / "src/Root.tsx").write_text(
        "import {ToonPhreak} from './toons/phreak/Phreak';\nimport {ToonRolldown, ToonRolldown_DURATION} from './toons/rolldown/Short';\n"
        '<Composition id="ToonPhreak" />\n<Composition id="ToonRolldown" component={ToonRolldown} />\n')
    toon.unregister(tmp_path, "rolldown")
    left = (tmp_path / "src/Root.tsx").read_text()
    assert "rolldown" not in left.lower() and "ToonPhreak" in left


def test_research_uses_the_toon_prompt(monkeypatch):
    seen = {}
    monkeypatch.setattr(agents, "gather_signals", lambda film=False: ([], []))
    monkeypatch.setattr(agents, "load_prompt", lambda name, **kw: seen.setdefault("name", name) or "p")
    monkeypatch.setattr(agents.helper, "call_json", lambda *a, **k: {"ideas": []})
    monkeypatch.setattr(agents, "_claude", lambda *a, **k: {"ideas": []})
    agents.research_ideas({"default_format": "toon", "duo": {"asker": "A", "explainer": "B"},
                           "channel": {"niche": "n"}}, [], 3)
    assert seen["name"] == "research_toon"
    assert (ROOT / "src/yt_auto/prompts/research_toon.md").exists()


def test_clear_partial_removes_a_half_built_short(tmp_path):
    (tmp_path / "src/toons/rolldown").mkdir(parents=True)
    (tmp_path / "src/toons/rolldown/story.ts").write_text("x")
    (tmp_path / "src/Root.tsx").write_text("import {ToonRolldown} from './toons/rolldown/Short';\nkeep\n")
    (tmp_path / "scripts").mkdir()
    (tmp_path / "scripts/toon_sounds.py").write_text(
        "def phreak():\n    return 1\n\n\ndef rolldown():\n    return 2\n\n\ndef save(n, x):\n    pass\n\n\nif __name__ == '__main__':\n    pass\n")
    toon.clear_partial(tmp_path, "rolldown")
    assert not (tmp_path / "src/toons/rolldown").exists() and (tmp_path / "src/Root.tsx").read_text() == "keep\n"
    snd = (tmp_path / "scripts/toon_sounds.py").read_text()
    assert "def rolldown" not in snd and "def phreak" in snd and "def save" in snd and "__main__" in snd


def test_inputs_key_tracks_content(tmp_path):
    a = tmp_path / "a.json"
    a.write_text("1")
    d = tmp_path / "bundle"
    d.mkdir()
    (d / "index.html").write_text("x")
    k1 = toon_kaggle.inputs_key({"n.json": a, "bundle": d}, {"slug": "s"})
    assert k1 == toon_kaggle.inputs_key({"n.json": a, "bundle": d}, {"slug": "s"})
    assert k1 != toon_kaggle.inputs_key({"n.json": a, "bundle": d}, {"slug": "t"})
    (d / "index.html").write_text("y")
    assert k1 != toon_kaggle.inputs_key({"n.json": a, "bundle": d}, {"slug": "s"})


def _fake_kaggle(monkeypatch, nonce_out):
    calls = []
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))
    monkeypatch.setattr(toon_kaggle, "user", lambda: "me")
    monkeypatch.setattr(toon_kaggle.time, "sleep", lambda s: None)
    monkeypatch.setattr(toon_kaggle, "push_dataset", lambda *a: calls.append(("dataset",)))

    def k(args, timeout=1800, check=True):
        calls.append(tuple(args[:2]))
        if args[1] == "push":
            return "Kernel version 5 successfully pushed."
        if args[1] == "status":
            return 'me/yt-auto-toon-voice has status "KernelWorkerStatus.COMPLETE"'
        if args[1] == "output":
            d = Path(args[args.index("-p") + 1])
            (d / "results.json").write_text(json.dumps({"nonce": nonce_out(), "ok": True}))
        return ""
    monkeypatch.setattr(toon_kaggle, "_k", k)
    return calls


def test_run_job_waits_for_a_pending_run_instead_of_pushing_again(tmp_path, monkeypatch):
    f = tmp_path / "narration.json"
    f.write_text("{}")
    files, spec = {"narration.json": f}, {"slug": "s"}
    (tmp_path / "kaggle-voice.pending.json").write_text(json.dumps({"key": toon_kaggle.inputs_key(files, spec), "nonce": "abc"}))
    calls = _fake_kaggle(monkeypatch, lambda: "abc")
    res = toon_kaggle.run_job("voice", files, spec, tmp_path, timeout_min=5)
    assert res["nonce"] == "abc" and ("dataset",) not in calls and ("kernels", "push") not in calls
    assert not (tmp_path / "kaggle-voice.pending.json").exists()


def test_run_job_pushes_when_inputs_changed(tmp_path, monkeypatch):
    f = tmp_path / "narration.json"
    f.write_text("{}")
    (tmp_path / "kaggle-voice.pending.json").write_text(json.dumps({"key": "old", "nonce": "abc"}))
    pushed = {}

    def nonce():
        return pushed.get("nonce", "none")
    calls = _fake_kaggle(monkeypatch, nonce)
    real_script = toon_kaggle.job_script
    monkeypatch.setattr(toon_kaggle, "job_script", lambda job, n: pushed.update(nonce=n) or real_script(job, n))
    res = toon_kaggle.run_job("voice", {"narration.json": f}, {"slug": "s"}, tmp_path, timeout_min=5)
    assert ("dataset",) in calls and ("kernels", "push") in calls and res["nonce"] == pushed["nonce"] != "abc"


def test_bundle_keeps_source_maps(tmp_path, monkeypatch):
    """`remotion render <bundle>` reads bundle.js.map on start (ENOENT otherwise, 2026-12-10)."""
    film = tmp_path / "film"
    (film / "public").mkdir(parents=True)

    def fake_run(cmd, cwd, timeout, env=None, what=""):
        out = Path(cmd[cmd.index("--out-dir") + 1])
        out.mkdir(parents=True)
        (out / "bundle.js").write_text("x")
        (out / "bundle.js.map").write_text("{}")
        return ""
    monkeypatch.setattr(toon, "_run", fake_run)
    b = toon.stage_bundle(_cfg(tmp_path), "demo", tmp_path / "job")
    assert (b / "bundle.js.map").exists() and not (tmp_path / "job" / "bundle_public").exists()


def test_description_lead_never_repeats_what_the_summary_says():
    assert toon.lead("How MIT students beat the lottery: a roll-down made tickets pay.", "how did mit students beat the lottery") \
        == "How MIT students beat the lottery: a roll-down made tickets pay."
    assert toon.lead("A roll-down made every ticket pay.", "how did mit students beat the lottery") \
        == "How did mit students beat the lottery? A roll-down made every ticket pay."
    assert toon.lead("A roll-down made every ticket pay.", "cash winfall loophole") \
        == "Cash winfall loophole: A roll-down made every ticket pay."


def test_run_job_gives_up_early_while_no_t4_is_free(tmp_path, monkeypatch):
    f = tmp_path / "narration.json"
    f.write_text("{}")
    clock = [1000.0]
    monkeypatch.setattr(toon_kaggle, "available", lambda: (True, "ok"))
    monkeypatch.setattr(toon_kaggle, "user", lambda: "me")
    monkeypatch.setattr(toon_kaggle, "push_dataset", lambda *a: None)
    monkeypatch.setattr(toon_kaggle.time, "time", lambda: clock[0])
    monkeypatch.setattr(toon_kaggle.time, "sleep", lambda s: clock.__setitem__(0, clock[0] + s))

    def k(args, timeout=1800, check=True):
        if args[1] == "push":
            return "Kernel version 1 successfully pushed."
        if args[1] == "status":
            return 'me/yt-auto-toon-voice has status "KernelWorkerStatus.QUEUED"'
        return ""
    monkeypatch.setattr(toon_kaggle, "_k", k)
    cancelled = []
    monkeypatch.setattr(toon_kaggle, "_cancel_kernel", cancelled.append)
    with pytest.raises(toon_kaggle.KaggleError, match="still queued after 20 min"):
        toon_kaggle.run_job("voice", {"narration.json": f}, {"slug": "s"}, tmp_path, timeout_min=60, queue_timeout_min=20)
    assert clock[0] - 1000 < 25 * 60                               # long before the 60 min timeout
    assert cancelled == ["me/yt-auto-toon-voice"]                  # zombie cancelled: frees a batch GPU session
    assert not (tmp_path / "kaggle-voice.pending.json").exists()   # pending note dropped with it (next push is fresh)
    assert toon._queue_min(toon.tcfg({})) == 20.0 and toon._queue_min({"kaggle": {"queue_timeout_min": 0}}) is None


# ---------------------------------------------------------------- director runner (2026-12-16 unstick)

def test_parse_stream_meters_a_killed_session():
    import json as _j
    lines = [
        _j.dumps({"type": "system", "subtype": "init"}),
        _j.dumps({"type": "assistant", "message": {"id": "m1", "usage": {"input_tokens": 10, "output_tokens": 5},
                  "content": [{"type": "tool_use", "name": "Bash", "input": {"command": "npx tsc --noEmit -p ."}}]}}),
        _j.dumps({"type": "assistant", "message": {"id": "m1", "usage": {"input_tokens": 10, "output_tokens": 5},
                  "content": [{"type": "text", "text": "x"}]}}),          # same message again: counted once
        _j.dumps({"type": "assistant", "message": {"id": "m2", "usage": {"input_tokens": 3, "output_tokens": 2,
                  "cache_creation_input_tokens": 100}, "content": []}}),
        "not json",
    ]
    info = toon._parse_stream("\n".join(lines))
    assert info["tools"] == 1 and info["last_tool"].startswith("Bash npx tsc")
    assert info["usage"] == {"input_tokens": 13, "output_tokens": 7, "cache_creation_input_tokens": 100}
    done = "\n".join([*lines, _j.dumps({"type": "result", "result": "ok", "num_turns": 4, "usage": {"input_tokens": 99}})])
    info = toon._parse_stream(done)
    assert info["result"] == "ok" and info["turns"] == 4 and info["usage"] == {"input_tokens": 99}


def test_director_minutes_fit_the_ci_job():
    assert toon.director_minutes({}, 150) == 150                              # no job end (laptop): as configured
    now = 1_000_000.0
    cfg = {"_job_end": now + 300 * 60}                                        # 300 min left, 90 reserved
    assert toon.director_minutes(cfg, 150, now) == 150
    cfg = {"_job_end": now + 120 * 60}
    assert toon.director_minutes(cfg, 150, now) == 30
    cfg = {"_job_end": now + 30 * 60}
    assert toon.director_minutes(cfg, 150, now) == 0


def test_director_timeout_is_a_resumable_timeout_never_retried_in_the_night():
    from yt_auto import heal
    e = toon.DirectorTimeout("toon director", 150, "last tool: Bash npx remotion render")
    assert heal.diagnose(e) == "timeout" and "timed out after 150 min" in str(e)
    calls = []

    def fn():
        calls.append(1)
        raise e
    try:
        heal.retry(fn, tries=3, sleep=lambda s: None)
    except toon.DirectorTimeout:
        pass
    assert calls == [1]                                     # no second from-scratch director session


def test_stage_direct_refuses_to_start_without_time(tmp_path, monkeypatch):
    import time as _t
    root = tmp_path / "film"
    (root / "src/toons").mkdir(parents=True)
    monkeypatch.setattr(toon, "film_root", lambda cfg: root)
    cfg = {"_job_end": _t.time() + 70 * 60}                 # 70 - 60 reserve = 10 min < director_min_start_min
    with pytest.raises(toon.DirectorTimeout):
        toon.stage_direct(cfg, {"slug": "abc"}, {"duration": 90.0, "lines": []})


def test_director_gl_is_llvmpipe_only_on_the_runner():
    assert toon.director_gl({}, {}) == "swangle"
    assert toon.director_gl({}, {"GITHUB_ACTIONS": "true"}) == "angle-egl"


def test_kaggle_no_t4_memo_skips_the_rest_of_the_run(monkeypatch):
    from yt_auto import toon_kaggle as tk
    monkeypatch.setattr(tk, "cli", lambda *a: True)
    monkeypatch.setattr(tk, "has_token", lambda *a: True)
    monkeypatch.setattr(tk, "user", lambda *a: "u")
    tk.no_t4_reset()
    assert tk.available() == (True, "ok")
    import time as _t
    tk._NO_T4["since"] = _t.time()
    ok, why = tk.available()
    assert not ok and "no T4" in why
    tk.no_t4_reset()


def test_claude_failures_classified_from_claude_not_from_scene_code():
    from yt_auto import heal
    assert toon.claude_failure_is_transient(1, "Claude AI usage limit reached|1797300000", "")
    assert toon.claude_failure_is_transient(1, "API Error: 529 overloaded", "")
    assert toon.claude_failure_is_transient(1, "", "fetch failed")            # CLI died before the session ran
    assert not toon.claude_failure_is_transient(1, "Invalid API key · Please run /login", "")
    assert not toon.claude_failure_is_transient(1, "Error: type check failed in Story.tsx", "")
    # the exception decides, even when its text quotes code with '500' or 'timeout' or '401' in it
    bug = toon.DirectorFailed("toon director failed: const timeout = 500; // 401 frames", transient=False)
    assert not heal.is_transient(bug) and heal.diagnose(bug) == "bug"
    lim = toon.DirectorFailed("toon director failed: usage limit", transient=True)
    assert heal.is_transient(lim) and heal.diagnose(lim) == "transient"


def test_kaggle_queue_streak_alerts_once_at_three(tmp_path, no_push):
    # Early warning (owner, 2026-12-20): 3 queued-no-T4 attempts in a row phone-alerts once; a landed
    # kernel resets the streak, and a 4th miss does not re-alert.
    assert toon_kaggle.queue_streak([]) == 0
    assert toon_kaggle.queue_streak([{"ok": False}, {"ok": True}, {"ok": False}]) == 1
    toon_kaggle.record_queue_result(False, root=tmp_path, now=1000.0)
    toon_kaggle.record_queue_result(False, root=tmp_path, now=2000.0)
    assert no_push == []
    toon_kaggle.record_queue_result(False, root=tmp_path, now=3000.0)
    assert len(no_push) == 1 and "Kaggle" in no_push[0][0][0]
    toon_kaggle.record_queue_result(False, root=tmp_path, now=4000.0)
    assert len(no_push) == 1
    toon_kaggle.record_queue_result(True, root=tmp_path, now=5000.0)
    entries = json.loads((tmp_path / "budget" / "kaggle.json").read_text())["entries"]
    assert toon_kaggle.queue_streak(entries) == 0


def test_cpu_stages_fit_the_ci_job():
    now = 1_000_000.0
    assert toon.stage_seconds({}, 10800, 60, "x", now) == 10800                   # laptop: as asked
    cfg = {"_job_end": now + 180 * 60}
    assert toon.stage_seconds(cfg, 10800, 105, "voice", now) == 75 * 60          # leaves the director + the rest
    with pytest.raises(toon.DirectorTimeout):
        toon.stage_seconds({"_job_end": now + 100 * 60}, 10800, 95, "voice", now)


def test_claude_limit_fallback_alerts_once_per_run(monkeypatch, no_push):
    # Owner, 2026-12-19: Claude's real subscription limit (invisible to the pipeline-only meter) phone-alerts
    # once per run; non-limit errors (timeouts etc.) stay quiet.
    from yt_auto import helper
    monkeypatch.setattr(helper, "_LIMIT_ALERTED", set())
    monkeypatch.setattr(helper, "_call_json", lambda *a, **k: {"ok": 1})
    helper.call_json("p", {}, {}, "claude-fallback", force=True, reason="TimeoutExpired after 600s")
    assert no_push == []
    helper.call_json("p", {}, {}, "claude-fallback", force=True, reason='{"error":"usage_limit_reached"} 429')
    helper.call_json("p", {}, {}, "claude-fallback", force=True, reason="429 usage limit")
    assert len(no_push) == 1 and "usage limit" in no_push[0][0][0]
    monkeypatch.setattr(helper, "_call_json", lambda *a, **k: None)
    assert helper.call_json("p", {}, {}, "claude-fallback", force=True, reason="429") is None
    assert len(no_push) == 2 and "no fallback" in no_push[1][0][0]


def test_director_runs_renders_in_the_foreground_without_secrets(tmp_path, monkeypatch):
    # 2026-12-20: a backgrounded proxy render left the headless director waiting for a notification until timeout.
    seen = {}

    class Stop(Exception):
        pass

    def fake_popen(cmd, env=None, **kw):
        seen.update(env)
        raise Stop
    monkeypatch.setattr(toon, "film_root", lambda cfg: tmp_path)
    monkeypatch.setattr(toon, "_director_log", lambda cfg, slug: tmp_path / "d.jsonl")
    monkeypatch.setattr(toon.subprocess, "Popen", fake_popen)
    monkeypatch.setenv("GH_TOKEN", "x")
    monkeypatch.setenv("KAGGLE_KEY", "x")
    with pytest.raises(Stop):
        toon._claude_code({}, "p", 3600, "toon repair", slug="abc")
    assert seen["CLAUDE_CODE_DISABLE_BACKGROUND_TASKS"] == "1"
    assert seen["BASH_DEFAULT_TIMEOUT_MS"] == seen["BASH_MAX_TIMEOUT_MS"] == "3600000"
    assert "GH_TOKEN" not in seen and "KAGGLE_KEY" not in seen


def _scene_tree(root, slug="abc"):
    for p, text in ((f"src/toons/{slug}/story.ts", "old"), ("src/toon/cast.ts", "kit"), ("src/Root.tsx", "root"),
                    ("scripts/toon_sounds.py", "snd")):
        (root / p).parent.mkdir(parents=True, exist_ok=True)
        (root / p).write_text(text)


def _repair_env(monkeypatch, root, session, tsc=lambda *a, **k: ""):
    monkeypatch.setattr(toon, "film_root", lambda cfg: root)
    monkeypatch.setattr(toon, "_claude_code", session)
    monkeypatch.setattr(toon, "_run", tsc)


def test_a_killed_repair_restores_the_scenes(tmp_path, monkeypatch):
    # 2026-12-18..21: repairs died in a proxy render and left half-edited scenes plus a lost video.
    _scene_tree(tmp_path)

    def killed(*a, **k):
        (tmp_path / "src/toons/abc/story.ts").write_text("half")
        (tmp_path / "src/toons/abc/new.ts").write_text("x")
        (tmp_path / "src/Root.tsx").write_text("half")
        raise toon.DirectorTimeout("toon repair", 60)
    _repair_env(monkeypatch, tmp_path, killed)
    with pytest.raises(toon.DirectorTimeout):
        toon.stage_repair({}, {"slug": "abc"}, "[fail] frame_01.jpg @ 0.0s: x")
    assert (tmp_path / "src/toons/abc/story.ts").read_text() == "old"
    assert not (tmp_path / "src/toons/abc/new.ts").exists()
    assert (tmp_path / "src/Root.tsx").read_text() == "root"


def test_a_repair_that_does_not_type_check_is_rolled_back_and_a_good_one_kept(tmp_path, monkeypatch):
    _scene_tree(tmp_path)
    story = tmp_path / "src/toons/abc/story.ts"

    def bad_tsc(*a, **k):
        raise RuntimeError("tsc")
    _repair_env(monkeypatch, tmp_path, lambda *a, **k: story.write_text("new"), bad_tsc)
    with pytest.raises(RuntimeError):
        toon.stage_repair({}, {"slug": "abc"}, "x")
    assert story.read_text() == "old"
    monkeypatch.setattr(toon, "_run", lambda *a, **k: "")
    toon.stage_repair({}, {"slug": "abc"}, "x")
    assert story.read_text() == "new"


def test_repair_cannot_render_and_sees_the_flagged_frames(tmp_path, monkeypatch):
    _scene_tree(tmp_path / "film")
    (tmp_path / "job/qa_frames").mkdir(parents=True)
    (tmp_path / "job/qa_frames/frame_10.jpg").write_text("j")
    seen = {}

    def session(cfg, prompt, *a, **k):
        seen.update(k, prompt=prompt)
    _repair_env(monkeypatch, tmp_path / "film", session)
    toon.stage_repair({}, {"slug": "abc"}, "[fail] frame_10.jpg @ 73.3s: blank", tmp_path / "job")
    assert str(tmp_path / "job/qa_frames/frame_10.jpg") in seen["prompt"] and "$images" not in seen["prompt"]
    assert seen["deny"] == (toon.NO_RENDER,) and seen["add_dirs"] == (tmp_path / "job/qa_frames",)


def test_denied_tools_leave_the_allow_list(tmp_path, monkeypatch):
    cmds = []

    class Stop(Exception):
        pass

    def fake_popen(cmd, **kw):
        cmds.append(cmd)
        raise Stop
    monkeypatch.setattr(toon, "film_root", lambda cfg: tmp_path)
    monkeypatch.setattr(toon, "_director_log", lambda cfg, slug: tmp_path / "d.jsonl")
    monkeypatch.setattr(toon.subprocess, "Popen", fake_popen)
    with pytest.raises(Stop):
        toon._claude_code({}, "p", 60, "toon repair", deny=(toon.NO_RENDER,), add_dirs=(tmp_path,))
    c = cmds[0]
    assert c.count(toon.NO_RENDER) == 1 and c[c.index(toon.NO_RENDER) - 1] == "--disallowedTools"
    assert c[c.index("--add-dir") + 1] == str(tmp_path)


def _finished_job(tmp_path):
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_text("old video")
    (job / "metadata.json").write_text('{"title": "T"}')
    (job / "qa.json").write_text('{"verdict": "fail", "notes": "n"}')
    (job / "script.json").write_text(json.dumps(_sc()))
    return job


def test_a_failed_rerender_puts_the_finished_video_back(tmp_path):
    job = _finished_job(tmp_path)
    with pytest.raises(ValueError):
        with toon.render_or_rollback(job):
            assert not (job / "video.mp4").exists()
            (job / "video.mp4").write_text("broken")
            raise ValueError
    assert (job / "video.mp4").read_text() == "old video" and (job / "qa.json").exists()
    with toon.render_or_rollback(job):
        (job / "video.mp4").write_text("new video")
    assert (job / "video.mp4").read_text() == "new video"
    assert not (job / "qa.json").exists() and not (job / ".prev").exists()     # a new render never keeps the old verdict


def test_repair_toon_keeps_the_video_on_a_timeout_but_fails_loudly_on_a_bug(tmp_path, monkeypatch):
    from yt_auto import heal
    job = _finished_job(tmp_path)
    notes = "[fail] frame_10.jpg @ 73.3s: blank"

    def boom(exc):
        def build(*a, **k):
            raise exc
        return build
    monkeypatch.setattr(toon, "build_toon", boom(toon.DirectorTimeout("toon repair", 60)))
    assert toon.repair_toon({}, job, notes) == job
    assert (job / "video.mp4").read_text() == "old video"
    assert json.loads((job / "qa.json").read_text())["verdict"] == "fail"      # never turned into a pass
    assert heal.gave_up_tonight(job)
    monkeypatch.setattr(toon, "build_toon", boom(toon.DirectorFailed("please run /login", transient=False)))
    with pytest.raises(toon.DirectorFailed):
        toon.repair_toon({}, job, notes)
    assert (job / "video.mp4").exists()


@pytest.mark.parametrize("dies_in", ["repair", "render"])
def test_build_keeps_and_persists_the_failed_video_when_a_repair_runs_out_of_time(tmp_path, monkeypatch, dies_in):
    from yt_auto import heal
    job = _finished_job(tmp_path)
    cfg = {"_root": tmp_path, "output_dir": "out", "film": {"dir": "film"}}
    (job / "script.json").write_text(json.dumps(_sc(description="d")))
    renders, persisted = [], []

    def render(cfg, sc, job):
        if dies_in == "render" and renders:
            raise toon.DirectorTimeout("toon fallback render", 5)
        renders.append(1)
        (job / "raw.mp4").write_text(f"render {len(renders)}")
        return job / "raw.mp4"

    def repair(*a, **k):
        if dies_in == "repair":
            raise toon.DirectorTimeout("toon repair", 60)
    timings = {"duration": 90.0, "lines": []}
    for name, fn in {"stage_voice": lambda *a: timings, "fit_length": lambda c, sc, j, t: (sc, t), "stage_direct": lambda *a: {},
                     "faces_check": lambda *a: (True, "OK"), "camera_check": lambda *a: (True, "OK"),
                     "joints_check": lambda *a: (True, "OK"), "stage_sounds": lambda *a: None, "stage_render": render,
                     "master": lambda c, raw, out: out.write_text(raw.read_text()), "speech_coverage": lambda *a: 1.0,
                     "stage_thumbnails": lambda *a: ["t"], "stage_repair": repair, "write_srt": lambda *a, **k: None,
                     "persist_toon": lambda c, j, sc, release_only=False: persisted.append(
                         ((j / "video.mp4").exists() and (j / "video.mp4").read_text(), release_only))}.items():
        monkeypatch.setattr(toon, name, fn)
    monkeypatch.setattr(toon.subprocess, "run", lambda *a, **k: type("R", (), {"stdout": "90.0", "returncode": 0})())
    monkeypatch.setattr(agents, "ebur128", lambda v: (-14.0, -3.0))
    monkeypatch.setattr(agents, "qa_review", lambda c, j, force=False: (
        (j / "qa.json").write_text('{"verdict": "fail"}'), {"verdict": "fail", "notes": "[fail] frame_10.jpg @ 73.3s: blank"})[1])
    assert toon.build_toon(cfg, None, job) == job
    assert persisted[-1] == ("render 1", False)                                # the finished video left the runner
    assert json.loads((job / "qa.json").read_text())["verdict"] == "fail"      # still a fail, never auto-published
    assert json.loads((job / "metadata.json").read_text())["duration_s"] == 90.0
    assert heal.gave_up_tonight(job)


def test_finish_never_rejudges_or_publishes_a_video_whose_repair_gave_up(cfg, tmp_path, monkeypatch, fake_notion):
    # While Claude is limited the visual check only warns: re-judging the kept video would have published it.
    job = _finished_job(tmp_path)
    (job / "job.json").write_text('{"format": "toon"}')
    (job / "qa.json").write_text(json.dumps({"verdict": "fail", "notes": "[fail] frame_10.jpg @ 73.3s: blank"}))
    builds = []

    def build(*a, **k):
        builds.append(1)
        raise toon.DirectorFailed("You've hit your limit", transient=True)
    monkeypatch.setattr(toon, "build_toon", build)
    monkeypatch.setattr(agents, "vision_check", lambda *a: pytest.fail("the kept video was judged again"))
    monkeypatch.setattr(pipeline, "preview", lambda *a: pytest.fail("a failed video was uploaded"))
    nc = fake_notion([{"Title": "T", "Status": "Idea", "Format": "toon"}])
    res = pipeline.finish(cfg, nc, nc.rows[0], job, "toon")
    assert res["Status"] == "Failed" and "frame_10" in nc.rows[0]["QA Notes"] and builds == [1]
    pipeline.finish(cfg, nc, nc.rows[0], job, "toon")
    assert builds == [1]                                                       # no second repair the same night


def test_nested_rollbacks_do_not_share_a_folder(tmp_path):
    job = _finished_job(tmp_path)
    with pytest.raises(ValueError):
        with toon.render_or_rollback(job):
            (job / "video.mp4").write_text("second")
            with toon.render_or_rollback(job):
                (job / "video.mp4").write_text("third")
            raise ValueError
    assert (job / "video.mp4").read_text() == "old video" and not list(job.glob(".prev*"))


def test_a_dead_build_never_overwrites_the_release_video_with_an_unreviewed_one(tmp_path, monkeypatch):
    from yt_auto import cuts
    job, skips = _finished_job(tmp_path), []
    monkeypatch.setattr(cuts, "persist", lambda *a, skip=(), **k: skips.append(skip))
    cfg = {"_root": tmp_path, "film": {"dir": "film"}}
    toon.persist_toon(cfg, job, {"slug": "abc"}, release_only=True)            # reviewed: rides along
    os.utime(job / "qa.json", (1, 1))                                          # a newer, unreviewed video
    toon.persist_toon(cfg, job, {"slug": "abc"}, release_only=True)
    toon.persist_toon(cfg, job, {"slug": "abc"})                               # between stages: the same rule
    assert skips == [(), *[("video.mp4", "metadata.json", "qa.json")] * 2]


def test_restore_render_is_all_or_nothing(tmp_path, monkeypatch):
    import subprocess as sp
    have = {"qa.json", "metadata.json", "video.mp4"}

    def gh(cmd, **k):
        name = cmd[cmd.index("-p") + 1]
        if name not in have:
            if k.get("check"):
                raise sp.CalledProcessError(1, cmd)
            return
        (tmp_path / name).write_text("x")
    monkeypatch.setattr(sp, "run", gh)
    pipeline._restore_render({"_root": tmp_path}, tmp_path, "toon-abc")
    assert toon._reviewed(tmp_path)
    have.discard("video.mp4")
    pipeline._restore_render({"_root": tmp_path}, tmp_path, "toon-abc")
    assert not list(tmp_path.iterdir())


def test_the_claude_limit_wording_counts_as_transient():
    assert toon.claude_failure_is_transient(1, "You've hit your limit · resets 3pm", "")
    assert toon.claude_failure_is_transient(1, "You've hit your weekly limit", "")
    spend = "You've hit your org's monthly spend limit \u00b7 ask your admin to raise it"      # 2026-12-21: was taken for a bug
    assert toon.claude_failure_is_transient(1, spend, "") and heal.is_transient(RuntimeError(spend))
    from yt_auto import helper
    assert helper._LIMIT_RE.search(spend)


def test_finish_does_not_rejudge_a_toon_its_build_just_failed(cfg, tmp_path, monkeypatch, fake_notion):
    job = _finished_job(tmp_path)

    def repaired(c, j, notes):                                                 # both passes used up, no give-up marker
        (j / "video.mp4").write_text("new video")
        (j / "qa.json").write_text(json.dumps({"verdict": "fail", "notes": "[fail] frame_02.jpg @ 4.0s: blank"}))
        return j
    monkeypatch.setattr(toon, "repair_toon", repaired)
    monkeypatch.setattr(agents, "vision_check", lambda *a: pytest.fail("judged twice"))
    monkeypatch.setattr(pipeline, "preview", lambda *a: pytest.fail("a failed video was uploaded"))
    nc = fake_notion([{"Title": "T", "Status": "Idea", "Format": "toon"}])
    assert pipeline.finish(cfg, nc, nc.rows[0], job, "toon")["Status"] == "Failed"


def test_repair_toon_does_not_keep_an_unreviewed_video(tmp_path, monkeypatch):
    job = _finished_job(tmp_path)
    os.utime(job / "qa.json", (1, 1))

    def dead(*a, **k):
        raise toon.DirectorTimeout("toon repair", 60)
    monkeypatch.setattr(toon, "build_toon", dead)
    with pytest.raises(toon.DirectorTimeout):
        toon.repair_toon({}, job, "[fail] frame_10.jpg @ 73.3s: blank")


def _unseen_job(cfg, monkeypatch, vision):
    from yt_auto import cuts
    job = cfg["_root"] / "out/20261222-rolldown-toon"
    job.mkdir(parents=True)
    for n, text in (("video.mp4", "v"), ("metadata.json", '{"title": "T", "duration_s": 90}'), ("job.json", '{"format": "toon"}'), ("thumbnail.jpg", "t"),
                    ("script.json", json.dumps(_sc(story_check={"verdict": "pass"})))):
        (job / n).write_text(text)
    voice = toon.film_root(cfg) / "public/voice"
    voice.mkdir(parents=True, exist_ok=True)
    (voice / "rolldown.json").write_text(json.dumps({"duration": 90, "lines": [{"start": 0, "end": 2, "text": "Hi"}]}))
    monkeypatch.setattr(agents, "deterministic_checks", lambda j, c=None: ([("ok", "fine")], {"duration_s": 90}))
    monkeypatch.setattr(agents, "extract_frames", lambda j, d, n=12: [(j / "frame_01.jpg", 0.0)])
    monkeypatch.setattr(agents, "script_check", lambda c, j: {"issues": []})
    monkeypatch.setattr(toon, "story_qa", lambda c, sc: [("ok", "story")])
    monkeypatch.setattr(agents, "vision_check", vision)
    monkeypatch.setattr(toon, "repair_toon", lambda *a: pytest.fail("repaired or re-rendered an unseen video"))
    monkeypatch.setattr(cuts, "persist", lambda *a, **k: None)
    return job


def _limited(*a):
    raise RuntimeError("claude failed:\n429 script limit, frame_01.jpg cut off")    # words the other kinds match on


def test_a_video_nobody_saw_waits_and_only_its_check_runs_next_night(cfg, monkeypatch, fake_notion, no_push):
    from yt_auto import heal
    job = _unseen_job(cfg, monkeypatch, _limited)
    uploads = []
    monkeypatch.setattr(pipeline, "preview", lambda c, j: uploads.append(j) or {"note": "p"})
    monkeypatch.setattr(pipeline, "_stash", lambda *a: {})
    nc = fake_notion([{"Title": "T", "Status": "Rendered", "Format": "toon", "Job": "out/20261222-rolldown-toon"}])
    res = pipeline.finish(cfg, nc, nc.rows[0], job, "toon")
    assert res["Status"] == "Failed" and uploads == [] and pipeline._last_kind(nc.rows[0]) == "unseen"
    assert heal.fail_lines(res["QA Notes"], "visual") == "" == heal.fail_lines(res["QA Notes"], "script")
    for night in range(1, 6):                                                  # longer than heal.max_nights
        pipeline.heal_pass(cfg, nc, "", [])
        assert nc.rows[0]["Status"] == "Failed" and f"wait:{night}" in nc.rows[0]["Alerts"] and uploads == []
    assert len([p for p in no_push if "visual check" in p[0][0]]) == 1         # told once, on the third night
    monkeypatch.setattr(agents, "vision_check", lambda *a: {"verdict": "pass", "issues": [], "summary": "ok"})
    pipeline.heal_pass(cfg, nc, "", [])
    assert nc.rows[0]["Status"] == "Needs Approval" and uploads == [job]
    assert (job / "timing.json").exists() and (job / "captions.srt").exists()


def test_unseen_next_to_a_real_fail_is_still_repaired():
    from yt_auto import heal
    unseen = f"{heal.UNSEEN}, trying again next night: 429"
    assert heal.diagnose(qa_notes=unseen) == "unseen"
    assert heal.diagnose(qa_notes=f"{unseen}\n[fail] motion gate FAIL: hard cuts 4") == "visual"
    assert heal.fail_lines(f"{unseen}\n[fail] motion gate FAIL", "visual") == "[fail] motion gate FAIL"


def _unseen_row(**k):
    from yt_auto import heal
    return {"Title": "T", "Status": "Failed", "Format": "toon", "Job": "out/20261222-rolldown-toon", "Alerts": "qa:unseen",
            "QA Notes": f"{heal.UNSEEN}, trying again next night: 429", **k}


@pytest.mark.parametrize("lost,release,rebuilds", [
    ("video.mp4", {"video.mp4"}, False),        # the download failed, the release still has it
    ("script.json", None, False),               # GitHub could not say
    ("thumbnail.jpg", {"thumbnail.jpg"}, False),
    ("video.mp4", set(), True),                 # really gone
])
def test_a_failed_restore_never_rebuilds_a_held_video(cfg, monkeypatch, fake_notion, no_push, lost, release, rebuilds):
    job = _unseen_job(cfg, monkeypatch, lambda *a: pytest.fail("checked an incomplete restore"))
    (job / lost).unlink()
    monkeypatch.setattr(pipeline, "_restore_job", lambda c, r: job if (job / "script.json").exists() else None)
    monkeypatch.setattr(pipeline, "_release_files", lambda c, t: release)
    built = []
    monkeypatch.setattr(pipeline, "produce", lambda c, n, r, *a, **k: built.append(1) or {**r, "Status": "Needs Approval"})
    nc = fake_notion([_unseen_row()])
    pipeline.heal_pass(cfg, nc, "", [])
    assert bool(built) == rebuilds
    assert ("wait:1" in nc.rows[0]["Alerts"]) != rebuilds


def test_a_held_video_without_job_json_is_still_judged_as_a_toon(cfg, monkeypatch, fake_notion, no_push):
    job = _unseen_job(cfg, monkeypatch, _limited)
    (job / "job.json").unlink()
    monkeypatch.setattr(pipeline, "_release_files", lambda c, t: {"video.mp4"})
    monkeypatch.setattr(pipeline, "preview", lambda *a: pytest.fail("published unseen"))
    nc = fake_notion([_unseen_row()])
    pipeline.heal_pass(cfg, nc, "", [])
    assert nc.rows[0]["Status"] == "Failed" and pipeline._last_kind(nc.rows[0]) == "unseen"


def test_a_repair_that_gives_up_keeps_the_rows_fail_not_an_older_verdict(cfg, monkeypatch, fake_notion, no_push):
    job = _unseen_job(cfg, monkeypatch, lambda *a: pytest.fail("judged again"))
    (job / "qa.json").write_text(json.dumps({"verdict": "fail", "notes": _unseen_row()["QA Notes"]}))      # an old upload
    monkeypatch.setattr(toon, "repair_toon", lambda c, j, notes: toon._note(j, repair="gave_up") or j)
    nc = fake_notion([_unseen_row(**{"Alerts": "wait:1, qa:visual", "QA Notes": "[fail] frame_02.jpg @ 4.0s: blank"})])
    pipeline.heal_pass(cfg, nc, "", [])
    assert "frame_02" in nc.rows[0]["QA Notes"] and pipeline._last_kind(nc.rows[0]) == "visual"


def test_the_new_verdict_reaches_the_release(cfg, monkeypatch, fake_notion, no_push):
    from yt_auto import cuts
    job = _unseen_job(cfg, monkeypatch, lambda *a: {"verdict": "fail", "issues": [], "summary": "blank wall"})
    sent = []
    monkeypatch.setattr(cuts, "_on_ci", lambda: True)
    monkeypatch.setattr("subprocess.run", lambda cmd, **k: sent.append(cmd))
    monkeypatch.setattr(pipeline, "finish", lambda *a, **k: {"Status": "Failed", "Alerts": "qa:visual"})
    pipeline.heal_pass(cfg, fake_notion([_unseen_row()]), "", [])
    assert sent == [["gh", "release", "upload", "toon-rolldown", str(job / "qa.json"), "--clobber"]]


def test_waiting_videos_take_turns_with_other_failed_rows(cfg, monkeypatch, fake_notion):
    cfg.setdefault("heal", {})["per_night"] = 1
    seen = []
    monkeypatch.setattr(pipeline, "heal_one", lambda c, n, r, *a, **k: seen.append(r["Title"]) or r)
    nc = fake_notion([_unseen_row(Title="held", Alerts="wait:2, qa:unseen"), _unseen_row(Title="other", Alerts="qa:visual, heal:1")])
    pipeline.heal_pass(cfg, nc, "", [])
    assert seen == ["other"]


@pytest.mark.parametrize("verdict,status", [("pass", "Needs Approval"), ("fail", "Failed")])
def test_recheck_pass_judges_a_finished_video_and_never_repairs(cfg, monkeypatch, fake_notion, no_push, verdict, status):
    _unseen_job(cfg, monkeypatch, lambda *a: {"verdict": verdict, "summary": "x", "issues": [] if verdict == "pass" else [
        {"severity": "fail", "problem": "blank wall", "frame": "frame_02.jpg"}]})    # a repair would pytest.fail
    monkeypatch.setattr(pipeline, "preview", lambda *a: {"note": "n", "video_id": ""})
    nc = fake_notion([_unseen_row(), _unseen_row(Title="other", Alerts="qa:visual", Job="")])
    done = pipeline.recheck_pass(cfg, nc)
    assert done == {nc.rows[0]["_id"]} and nc.rows[0]["Status"] == status
    assert nc.rows[1]["Status"] == "Failed" and (status != "Failed" or pipeline._last_kind(nc.rows[0]) == "visual")
    assert "heal:" not in nc.rows[0]["Alerts"]


def test_recheck_pass_never_strands_a_row_when_the_upload_fails(cfg, monkeypatch, fake_notion, no_push):
    _unseen_job(cfg, monkeypatch, lambda *a: {"verdict": "pass", "issues": [], "summary": "ok"})

    def quota(*a):
        raise RuntimeError("quotaExceeded")
    monkeypatch.setattr(pipeline, "preview", quota)
    nc = fake_notion([_unseen_row()])
    assert pipeline.recheck_pass(cfg, nc) == {nc.rows[0]["_id"]}
    assert nc.rows[0]["Status"] == "Failed" and pipeline._last_kind(nc.rows[0]) != "unseen"


def test_recheck_pass_counts_one_waiting_night(cfg, monkeypatch, fake_notion, no_push):
    _unseen_job(cfg, monkeypatch, _limited)
    nc = fake_notion([_unseen_row()])
    done = pipeline.recheck_pass(cfg, nc)
    assert "wait:1" in nc.rows[0]["Alerts"] and pipeline._last_kind(nc.rows[0]) == "unseen"
    assert pipeline.heal_pass(cfg, nc, "", [], exclude=done) == []          # not judged twice in one night


def test_release_files_tells_missing_from_unknown(monkeypatch):
    import subprocess as sp
    out = {}
    monkeypatch.setattr(sp, "run", lambda *a, **k: sp.CompletedProcess(a, **out))
    out.update(returncode=0, stdout="video.mp4\nqa.json\n", stderr="")
    assert pipeline._release_files({"_root": "."}, "t") == {"video.mp4", "qa.json"}
    out.update(returncode=1, stdout="", stderr="release not found")
    assert pipeline._release_files({"_root": "."}, "t") == set()
    out.update(stderr="HTTP 502")
    assert pipeline._release_files({"_root": "."}, "t") is None


# ---------------------------------------------------------------- 2026-12-29: shake, flicker, wasted nights

def _node(monkeypatch, rc, out):
    monkeypatch.setattr(toon.subprocess, "run", lambda *a, **k: type("R", (), {"returncode": rc, "stdout": out, "stderr": ""})())


def test_camera_check_verdicts(monkeypatch):
    _node(monkeypatch, 0, "\nOK: steady camera, no flicker, no blocked faces (900 frames)")
    assert toon.camera_check(_cfg(Path('.')), "x")[0] is True
    _node(monkeypatch, 1, "flicker   frames 22-38 (0.73-1.27 s)  clerk\n\n1 camera problems over 900 frames")
    ok, out = toon.camera_check(_cfg(Path('.')), "x")
    assert ok is False and "clerk" in out
    _node(monkeypatch, 2, "boom")
    assert toon.camera_check(_cfg(Path('.')), "x")[0] is None


def test_camera_failures_go_back_to_the_director():
    assert heal.diagnose(qa_notes="[fail] camera check: flicker frames 22-38 clerk") == "visual"


def test_reference_short_passes_its_own_camera_check():
    """Every new Short copies phreak and the kit: if they shake or flicker, so does the channel."""
    import shutil
    from pathlib import Path
    film = Path(__file__).parent.parent / "film"
    if not shutil.which("node") or not (film / "node_modules/@esbuild/linux-x64").exists():
        pytest.skip("film/ has no Linux node_modules here")
    ok, out = toon.camera_check({"_root": film.parent, "film": {"dir": "film"}}, "phreak")
    assert ok is True, out


def _film_with_node():
    import shutil
    import sys
    from pathlib import Path
    film = Path(__file__).parent.parent / "film"
    if not shutil.which("node") or not list(film.glob(f"node_modules/@esbuild/{sys.platform}-*")):
        pytest.skip("film/ has no node_modules for this machine")
    return film


def test_camera_wipes_between_sets_instead_of_flying_over_the_gap():
    import subprocess
    js = '''
import {build} from 'esbuild';
const r = await build({entryPoints: ['src/toon/motion.ts'], bundle: true, format: 'esm', write: false, logLevel: 'error'});
const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
const A = {f: 0, pos: [0, 1.5, 4], look: [0, 1.5, 0], fov: 40}, B = {f: 40, pos: [40, 1.5, 4], look: [40, 1.5, 0], fov: 40};
const xs = (K) => Array.from({length: 60}, (_, f) => m.camFromKeys(K, f, {hand: 0}));
const gap = (c) => c.look[0] > 3 && c.look[0] < 37;
const jump = xs([A, B]), i = jump.findIndex((c) => c.look[0] > 20);
const ok = !jump.some(gap) && Math.abs(jump[i].wipe - 0.5) < 0.1 && Math.abs(jump[i - 1].wipe - 0.5) < 0.1 && !jump[i - 8].wipe && !jump[i + 8].wipe
  && xs([A, {...B, fly: true}]).some(gap) && !xs([A, {...B, pos: [8, 1.5, 4], look: [8, 1.5, 0]}]).some((c) => c.wipe);
const near = xs([A, {...B, f: 20}, {...A, f: 24}]), n = m.setChanges([A, {...B, f: 20}, {...A, f: 24}]);
const both = n.length === 2 && n.every((s) => Math.abs(near[s].wipe - 0.5) < 0.1 && Math.abs(near[s - 1].wipe - 0.5) < 0.1);
console.log(ok && both ? 'OK' : 'BAD');
'''
    res = subprocess.run(["node", "--input-type=module", "-e", js], cwd=_film_with_node(), capture_output=True, text=True, timeout=120)
    assert res.stdout.strip() == "OK", res.stdout + res.stderr


def test_camera_check_flags_empty_shots_between_sets(tmp_path):
    """The same Short with every set change flown for real must fail, and pass with the kit's wipe."""
    import subprocess
    film = _film_with_node()
    run = lambda *a: subprocess.run(["node", "scripts/toon_camera.mjs", "debugdoor", *a], cwd=film, capture_output=True, text=True, timeout=300).stdout   # noqa: E731
    assert "empty " not in run()
    assert "empty " in run("--no-wipe")


def test_scene_problems_ignores_arm_snaps_alone(monkeypatch):
    monkeypatch.setattr(toon, "faces_check", lambda c, s: (True, "OK"))
    monkeypatch.setattr(toon, "camera_check", lambda c, s: (True, "OK"))
    monkeypatch.setattr(toon, "joints_check", lambda c, s: (False, "3 arm jumps over 900 frames"))
    for f, n in ((toon.faces_check, "faces_check"), (toon.camera_check, "camera_check"), (toon.joints_check, "joints_check")):
        f.__name__ = n
    assert toon.scene_problems({}, "x") == ""
    bad = lambda c, s: (False, "flicker\n1 camera problems over 9 frames")   # noqa: E731
    monkeypatch.setattr(toon, "camera_check", bad)
    text = toon.scene_problems({}, "x")
    assert "CAMERA CHECK" in text and "arm jumps" in text


def test_salvage_keeps_a_complete_short_after_a_timeout(tmp_path, monkeypatch):
    cfg = {"_root": tmp_path, "film": {"dir": "."}}
    d = tmp_path / "src/toons/abc"
    d.mkdir(parents=True)
    (tmp_path / "scripts").mkdir()
    (tmp_path / "src/Root.tsx").write_text(f'<Composition id="{toon.comp_id("abc")}" />')
    (tmp_path / "scripts/toon_sounds.py").write_text("def abc():\n    pass\n")
    for n in ("story.ts", "world.ts"):
        (d / n).write_text("x")
    monkeypatch.setattr(toon, "_run", lambda *a, **k: "")
    monkeypatch.setattr(toon, "faces_check", lambda c, s: (False, "1 problem ranges"))
    assert not toon.salvage(cfg, "abc") and not (d / "film.json").exists()      # no Short.tsx: not finished
    (d / "Short.tsx").write_text("x")
    assert toon.salvage(cfg, "abc") and json.loads((d / "film.json").read_text())["salvaged"]
    (d / "film.json").unlink()
    monkeypatch.setattr(toon, "faces_check", lambda c, s: (None, "SyntaxError"))      # the story does not even run
    assert not toon.salvage(cfg, "abc")
    monkeypatch.setattr(toon, "faces_check", lambda c, s: (True, "OK"))
    (d / "world.ts").write_text("import w from 'voice/phreak.words.json'")            # still a copy of the reference
    assert not toon.salvage(cfg, "abc")
    (d / "world.ts").write_text("x")

    def broken(*a, **k):
        raise RuntimeError("type-check failed")
    monkeypatch.setattr(toon, "_run", broken)
    assert not toon.salvage(cfg, "abc")


def test_a_crashed_check_is_repaired_and_a_missing_tool_waits():
    assert heal.diagnose(qa_notes="[fail] " + toon.could_not_run("face check", "TypeError: S.heads is not a function")) == "visual"
    assert heal.diagnose(qa_notes="[fail] " + toon.could_not_run("camera check", "TimeoutExpired: node")) == "unseen"


def test_a_repair_may_use_the_slack_the_director_left():
    cfg = {"_job_end": 1_000_000.0 + 100 * 60}
    assert toon.director_minutes(cfg, 60, 1_000_000.0) == 10
    assert toon.director_minutes(cfg, 60, 1_000_000.0, reserve_min=toon.FINISH_RESERVE_MIN) == 40


def test_a_timed_out_command_takes_its_detached_children_along(tmp_path):
    import subprocess
    import sys
    import time

    from yt_auto import film
    if not Path("/proc").is_dir():
        pytest.skip("Linux only")
    mark = tmp_path / "alive"
    child = f"import time,pathlib; time.sleep(3); pathlib.Path({str(mark)!r}).write_text('x')"
    code = f"import subprocess,sys,time; subprocess.Popen([sys.executable,'-c',{child!r}],start_new_session=True); time.sleep(30)"
    with pytest.raises(subprocess.TimeoutExpired):
        film._run([sys.executable, "-c", code], tmp_path, timeout=1)
    time.sleep(3)
    assert not mark.exists()


def test_script_checks_run_once_per_script(tmp_path):
    (tmp_path / "script.json").write_text(json.dumps({"lines": [{"text": "a"}]}))
    calls = []
    run = lambda: agents._once_per_script(tmp_path, "script", lambda: calls.append(1) or {"issues": []})   # noqa: E731
    assert run() == run() == {"issues": []} and calls == [1]
    (tmp_path / "script.json").write_text(json.dumps({"lines": [{"text": "b"}]}))
    run()
    assert calls == [1, 1]
    miss = lambda: agents._once_per_script(tmp_path, "story", lambda: calls.append(2) or [("warn", "unavailable")], keep=lambda r: False)   # noqa: E731
    miss(), miss()
    assert calls.count(2) == 2                                                  # an answer that is no verdict is asked again


def test_a_usage_limit_is_not_retried_in_the_night():
    tries = []

    def fn():
        tries.append(1)
        raise RuntimeError("You've hit your weekly limit")
    with pytest.raises(RuntimeError):
        heal.retry(fn, tries=3, sleep=lambda s: None)
    assert tries == [1]


def test_free_models_are_not_all_tried_again_right_after_failing(monkeypatch):
    from yt_auto import helper
    calls = []
    monkeypatch.setenv("YT_HELPER", "1")
    monkeypatch.setattr(helper, "_DEAD_AT", {})
    monkeypatch.setattr(helper, "_bin", lambda: "opencode")
    monkeypatch.setattr(helper, "_call_one", lambda *a: calls.append(a[1]))
    assert helper.call_json("p", {}, {}, "t", force=True) is None
    n = len(calls)
    assert helper.call_json("p", {}, {}, "t", force=True) is None and len(calls) == n >= 1
