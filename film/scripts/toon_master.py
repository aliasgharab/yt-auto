"""Master a rendered toon Short (film/TOON.md CHARACTERS + SOUND): face glow, -14 LUFS, true peak -2 dBTP.

    python3 scripts/toon_master.py out/phreak_raw.mp4 out/phreak.mp4            # CPU encoder (default)
    python3 scripts/toon_master.py raw.mp4 final.mp4 --encoder h264_nvenc       # only where a GPU may be used

- Face glow: the bright parts (white faces, lamps) are blurred and screen-blended back at 0.4 opacity.
- Loudness: two-pass linear loudnorm to -14 LUFS integrated, -2 dBTP, then measured again.
- Video encoder: libx264 if this ffmpeg has it, else libopenh264 (Fedora); never a GPU encoder by default.
"""
import argparse
import json
import subprocess


def measure(src: str, af_prefix: str = "") -> dict:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-vn", "-af", f"{af_prefix}loudnorm=I=-14:TP=-2:LRA=11:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    return json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])


def encoder(pref: str | None) -> list[str]:
    have = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    for enc in ([pref] if pref else []) + ["libx264", "libopenh264"]:
        if f" {enc} " in have:
            if enc == "libx264":
                return ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p"]
            if enc == "libopenh264":
                return ["-c:v", "libopenh264", "-b:v", "14M", "-maxrate", "20M", "-pix_fmt", "yuv420p"]
            return ["-c:v", enc, "-b:v", "14M", "-pix_fmt", "yuv420p"]
    raise SystemExit("no H.264 encoder in this ffmpeg")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--encoder", default=None)
    ap.add_argument("--glow", type=float, default=0.4)
    a = ap.parse_args()
    m = measure(a.src)
    norm = (f"loudnorm=I=-14:TP=-2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
            f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    # blend in RGB: a screen blend on YUV planes would also "screen" the chroma and tint the whole picture
    vf = (f"[0:v]format=gbrp,split[a][b];[b]curves=all='0/0 0.72/0 1/1',gblur=sigma=14[g];"
          f"[a][g]blend=all_mode=screen:all_opacity={a.glow},format=yuv420p[v]")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a.src, "-filter_complex", vf, "-map", "[v]", "-map", "0:a",
                    *encoder(a.encoder), "-af", f"{norm},aresample=48000", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", a.out], check=True)
    f = measure(a.out)
    print(f"{a.out}: {float(f['input_i']):.1f} LUFS, true peak {float(f['input_tp']):.1f} dBTP")


if __name__ == "__main__":
    main()
