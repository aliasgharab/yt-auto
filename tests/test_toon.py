import ast
import importlib.util
import json
from pathlib import Path

import pytest

from yt_auto import agents, heal, pipeline, toon, toon_kaggle

ROOT = Path(__file__).resolve().parents[1]


def _cfg(tmp_path, **extra):
    return {"_root": tmp_path, "output_dir": "out", "film": {"dir": "film"}, **extra}


# ---------------------------------------------------------------- script -> spec

def test_word_range_follows_the_length_lever_else_the_format():
    cfg = {"formats": {"toon": {"words": [170, 230]}}}
    assert toon.word_range(cfg, {"length": "s45"}) == (150, 170)
    assert toon.word_range(cfg, {"length": "s65"}) == (210, 230)
    assert toon.word_range(cfg, {"length": "nonsense"}) == (170, 230)
    assert toon.word_range({}, None) == (180, 240)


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
                   "TOONS (yt-auto's toon builder", "film.json", "--gl=swangle"):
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
    cfg = {**_cfg(tmp_path), "toon": {"takes": 2, "retake_rounds": 1}}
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
    assert calls[0][1:] == ["scripts/toon_voice.py", "demo", "--takes", "2", "--retake-rounds", "1"]
    assert json.loads((film / "narration/demo.json").read_text()) == toon.narration_spec(sc)
    assert json.loads((job / "build.json").read_text())["voice"]["where"] == "cpu"
    toon.stage_voice(cfg, sc, job)          # same lines, files present -> no second run
    assert len(calls) == 1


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
    monkeypatch.setattr(agents, "ebur128", lambda v: (-17.2, -3.0))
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


def test_qa_checks_pass(tmp_path, monkeypatch):
    job = tmp_path / "job"
    job.mkdir()
    (job / "video.mp4").write_bytes(b"x")
    (job / "thumbnail.jpg").write_bytes(b"x")
    (job / "script.json").write_text(json.dumps({"slug": "demo"}))
    (job / "metadata.json").write_text(json.dumps({"title": "T", "speech_coverage": 0.99, "description": "• A: https://a.org"}))
    monkeypatch.setattr(agents, "ebur128", lambda v: (-14.0, -3.4))
    monkeypatch.setattr(agents, "black_gaps", lambda v, d: [])
    monkeypatch.setattr(toon, "motion_gate", lambda cfg, v, j: {"passed": True, "fails": [], "values": {"avg moving area %": 36.8}})
    monkeypatch.setattr(toon, "faces_check", lambda cfg, slug: (True, "OK"))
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
    assert set(lv["length"]) == set(toon.LENGTHS)
    assert cfg["publish"]["slots_by_format"]["toon"]
