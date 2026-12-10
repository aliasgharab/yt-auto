"""Errata channel branding: avatar + banner images, channel description and keywords.

The images are drawn by the film project itself in the toon style (film/src/toons/brand/Brand.tsx:
ToonAvatar, ToonBanner, registered as the "Avatar" and "Banner" compositions), so they match the toon
Shorts: a golden-hour street from the toon kit (film/src/toon/), our own white-faced cast with clear
brows, ERRATA in Lilita One, and the one red hand-drawn ring (#FF2A2A). Rendered on the CPU
(--gl=swangle), ~15 s each.

  .venv/bin/python tools/branding.py            # render assets/branding/{avatar,banner}.png
  .venv/bin/python tools/branding.py --apply    # ...and set banner + description + keywords on YouTube
                                                #   (~150 quota units). The profile picture and the channel
                                                #   NAME/handle have no API: change them in YouTube Studio ->
                                                #   Customization -> Branding / Basic info.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/branding"
FILM = ROOT / "film"

NAME = "Errata"
HANDLE = "ErrataStories"
DESCRIPTION = (
    "Real people. Real tricks. One twist.\n\n"
    "Errata: a list of mistakes, found after the fact. Every system has one: a machine, a network, a game, "
    "a law, a market. These are the true stories of the people who found the flaw and used it, and what "
    "happened next. A toy whistle that opened the phone network. Students who beat a state lottery with "
    "arithmetic. A game-show contestant who memorised the \"random\" board.\n\n"
    "Cartoon stories under a minute, with sources in every description.\n\n"
    "Every system has a flaw. Go looking for it."
)
KEYWORDS = ('"Errata" "true stories" "animated stories" "cartoon stories" loopholes hacks scams "con artists" '
            'heists "how they did it" "tech history"')


def render():
    OUT.mkdir(parents=True, exist_ok=True)
    for comp, name in (("Avatar", "avatar.png"), ("Banner", "banner.png")):
        subprocess.run(["npx", "remotion", "still", comp, str(OUT / name), "--frame=30", "--gl=swangle", "--log=error"],
                       cwd=FILM, check=True)
    print(f"wrote {OUT}/avatar.png, {OUT}/banner.png")


def apply():
    sys.path.insert(0, str(ROOT / "src"))
    from googleapiclient.http import MediaFileUpload
    from yt_auto.youtube import _youtube

    yt = _youtube(manage=True)
    banner_url = yt.channelBanners().insert(
        media_body=MediaFileUpload(str(OUT / "banner.png"), mimetype="image/png")).execute()["url"]
    ch = yt.channels().list(part="brandingSettings", mine=True).execute()["items"][0]
    bs = ch.get("brandingSettings", {})
    bs.setdefault("channel", {}).update({"description": DESCRIPTION, "keywords": KEYWORDS,
                                          "defaultLanguage": "en", "country": "CA"})
    bs.setdefault("image", {})["bannerExternalUrl"] = banner_url
    yt.channels().update(part="brandingSettings", body={"id": ch["id"], "brandingSettings": bs}).execute()
    print(f"channel {ch['id']}: banner, description and keywords set. Now in YouTube Studio: rename the "
          f"channel to {NAME!r}, set the handle @{HANDLE}, and upload assets/branding/avatar.png as the picture.")


if __name__ == "__main__":
    render()
    if "--apply" in sys.argv:
        apply()
