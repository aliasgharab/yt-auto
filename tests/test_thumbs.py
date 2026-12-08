import json
from pathlib import Path

import pytest

from yt_auto import thumbs


def test_candidates_are_numbered_evenly_and_inside_the_video():
    c = thumbs.candidates(60.0, n=24)
    assert [x["n"] for x in c] == list(range(1, 25))
    assert c[0]["t"] == 0.4 and c[-1]["t"] == pytest.approx(59.6, abs=0.01)
    assert all(b["frame"] > a["frame"] for a, b in zip(c, c[1:]))
    assert c[5]["frame"] == round(c[5]["t"] * 30)


def test_clean_clamps_and_limits_words():
    s = thumbs.clean({"angle": "weird", "pick": 99, "crop": {"cx": 2, "cy": -1, "zoom": 9},
                      "headline": "free long distance calls today", "accent": "nope", "sub": "a b c d e f",
                      "place": "middle", "mark": {"x": 1.5, "y": 0.5, "r": 3}, "arrow": {"x": "bad", "y": 0.2}}, n=24)
    assert s["angle"] == "object" and s["pick"] == 24
    assert s["crop"] == {"cx": 1.0, "cy": 0.0, "zoom": 3.0}
    assert s["headline"] == "FREE LONG DISTANCE"                # max 3 words, upper case
    assert s["accent"] == "DISTANCE"                            # not a headline word -> the longest word
    assert s["sub"] == "A B C D"
    assert s["place"] == "top"
    assert s["mark"] == {"x": 1.0, "y": 0.5, "r": 0.3}
    assert s["arrow"] == {"x": 0.5, "y": 0.2}                   # unparseable value -> centre


def test_clean_keeps_a_valid_accent_and_needs_a_headline():
    s = thumbs.clean({"pick": 3, "crop": {"cx": 0.4, "cy": 0.6, "zoom": 1.5}, "headline": "$12 → $0", "accent": "$0", "place": "left"}, n=24)
    assert s["accent"] == "$0" and s["place"] == "left" and s["mark"] is None and s["arrow"] is None
    with pytest.raises(ValueError):
        thumbs.clean({"headline": "   "}, n=24)


def test_merge_fix_applies_only_what_the_reviewer_changed():
    base = thumbs.clean({"pick": 3, "crop": {"cx": 0.5, "cy": 0.5, "zoom": 1.5}, "headline": "ONE NOTE", "accent": "NOTE",
                         "place": "top", "mark": {"x": 0.4, "y": 0.4, "r": 0.1}}, n=24)
    assert thumbs.merge_fix(base, {"ok": True, "headline": "IGNORED"}, 24) == base
    fixed = thumbs.merge_fix(base, {"ok": False, "mark": {"x": 0.6, "y": 0.5, "r": 0.08}, "headline": ""}, 24)
    assert fixed["mark"] == {"x": 0.6, "y": 0.5, "r": 0.08} and fixed["headline"] == "ONE NOTE"
    assert thumbs.merge_fix(base, {"ok": False, "mark": None}, 24)["mark"] is None


def test_design_schema_asks_for_three_variants():
    v = thumbs.DESIGN_SCHEMA["properties"]["variants"]
    assert v["minItems"] == v["maxItems"] == 3
    assert {"pick", "crop", "headline", "accent", "place"} <= set(v["items"]["required"])
    assert set(thumbs.FORMATS) == {"film", "toon"}


def test_design_validates_the_models_reply(monkeypatch, tmp_path):
    from yt_auto import agents
    seen = {}

    def fake_claude(prompt, cfg, schema, **kw):
        seen["prompt"], seen["kw"] = prompt, kw
        return {"variants": [{"angle": a, "pick": 2, "crop": {"cx": 0.5, "cy": 0.5, "zoom": 1.4}, "headline": "ONE NOTE",
                              "accent": "NOTE", "place": "top"} for a in thumbs.ANGLES]}
    monkeypatch.setattr(agents, "_claude", fake_claude)
    sheet = tmp_path / "thumb_sheet.png"
    sheet.write_bytes(b"x")
    specs = thumbs.design({}, {"subject": "The Whistle", "title": "T", "summary": "S", "lines": [{"text": "Hook line."}]},
                          "toon", sheet, thumbs.candidates(20, n=6))
    assert len(specs) == 3 and specs[0]["headline"] == "ONE NOTE"
    assert "thumb_sheet.png" in seen["prompt"] and "Hook line." in seen["prompt"] and "9:16 Short" in seen["prompt"]
    assert seen["kw"]["tools"] == "Read" and seen["kw"]["cwd"] == tmp_path


def test_film_stage_falls_back_to_templates(monkeypatch, tmp_path):
    from yt_auto import film
    (tmp_path / "video.mp4").write_bytes(b"x")
    calls = []
    monkeypatch.setattr(film, "template_thumbnails", lambda cfg, f, sc, job: calls.append("template") or [Path("t.jpg")])

    def boom(*a, **k):
        calls.append("topic")
        raise RuntimeError("no claude")
    monkeypatch.setattr(thumbs, "make", boom)
    cfg = {"film": {}}
    assert film.stage_thumbnail(cfg, {"composition": "FilmX"}, {}, tmp_path) == [Path("t.jpg")]
    assert calls == ["topic", "template"]
    # no composition (compilations) or switched off -> straight to the templates
    calls.clear()
    film.stage_thumbnail(cfg, {}, {}, tmp_path)
    film.stage_thumbnail({"film": {"topic_thumbnails": False}}, {"composition": "FilmX"}, {}, tmp_path)
    assert calls == ["template", "template"]


def test_film_stage_uses_topic_thumbnails(monkeypatch, tmp_path):
    from yt_auto import film
    (tmp_path / "video.mp4").write_bytes(b"x")
    monkeypatch.setattr(thumbs, "make", lambda cfg, sc, job, comp, fmt: [Path(job) / f"{n}.jpg" for n in thumbs.NAMES]
                        if (comp, fmt) == ("FilmX", "film") else None)
    out = film.stage_thumbnail({"film": {}}, {"composition": "FilmX"}, {}, tmp_path)
    assert [p.name for p in out] == ["thumbnail.jpg", "thumbnail_b.jpg", "thumbnail_c.jpg"]


def test_thumbs_json_names_match_upload_and_ab_test():
    # upload sets thumbnail.jpg; thumbtest.py rotates A/B/C from these exact names
    assert thumbs.NAMES == ("thumbnail", "thumbnail_b", "thumbnail_c")
    assert json.dumps(thumbs.FORMATS["toon"]["size"]) == "[1080, 1920]"
