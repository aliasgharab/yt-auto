# yt-auto toon render benchmark on Kaggle (JOB = "cpu" or "gpu", set below).
# Renders real chunks of the reference Short "phreak" (a prebuilt Remotion bundle from the dataset) and times them.
#  cpu job: --gl=swangle vs --gl=angle-egl (Mesa llvmpipe when there is no GPU EGL), stills for a visual check,
#           then the whole Short in the faster mode.
#  gpu job: try to give Chrome the T4 (NVIDIA EGL/Vulkan user-space libraries matching the driver), time the
#           chunks if it works, then time the Chatterbox voice on CUDA.
JOB = "__JOB__"
import glob, json, os, pathlib, re, shutil, subprocess, time

W = pathlib.Path("/kaggle/working"); R_DIR = W / "r"; R_DIR.mkdir(parents=True, exist_ok=True)
os.makedirs("/kaggle/tmp", exist_ok=True)
(W / "stills").mkdir(exist_ok=True)
RES = {"job": JOB, "steps": []}
T0 = time.time()


def save():
    RES["elapsed_min"] = round((time.time() - T0) / 60, 1)
    (W / "results.json").write_text(json.dumps(RES, indent=1))


def sh(cmd, timeout=1800, cwd=None, env=None):
    t = time.time()
    try:
        p = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True, timeout=timeout, env=env)
        return p.returncode, p.stdout + p.stderr, round(time.time() - t, 1)
    except subprocess.TimeoutExpired as e:
        return -9, f"TIMEOUT after {timeout}s\n{(e.stdout or b'')[-2000:]!r}", round(time.time() - t, 1)


def step(name, cmd, timeout=1800, keep=1500, **kw):
    rc, out, dt = sh(cmd, timeout=timeout, **kw)
    RES["steps"].append({"step": name, "rc": rc, "seconds": dt, "tail": out[-keep:]})
    print(f"[{name}] rc={rc} {dt}s", flush=True)
    save()
    return rc, out, dt


# ---------- environment ----------
for k, c in {"nvidia": "nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader",
             "cpus": "nproc", "mem": "free -g | head -2", "egl_before": "ldconfig -p | grep -i -E 'libEGL|GLX_nvidia|vulkan' | head",
             "caps": "env | grep -i -E 'NVIDIA_(DRIVER|VISIBLE)' | sort", "devs": "ls /dev | grep -i -E 'nvidia|dri' | tr '\\n' ' '"}.items():
    RES[k] = sh(c)[1].strip()[-1200:]
save(); print(json.dumps(RES, indent=1), flush=True)
step("apt", "apt-get update -qq && apt-get install -y -qq libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 "
     "libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libasound2 libpango-1.0-0 libcairo2 libvulkan1 "
     "mesa-vulkan-drivers vulkan-tools libegl1 libegl-mesa0 libgl1-mesa-dri libglvnd0 >/dev/null 2>&1; echo apt=$?", timeout=900)

# ---------- the bundle + a Remotion CLI of the same version ----------
cands = glob.glob("/kaggle/input/**/index.html", recursive=True)
BUNDLE = os.path.dirname([c for c in cands if os.path.exists(os.path.join(os.path.dirname(c), "bundle.js"))][0]) if cands else None
if not BUNDLE:
    arc = (glob.glob("/kaggle/input/**/bundle.tar", recursive=True) + glob.glob("/kaggle/input/**/bundle.zip", recursive=True))[0]
    shutil.unpack_archive(arc, "/kaggle/tmp/bundle_x"); BUNDLE = os.path.dirname(glob.glob("/kaggle/tmp/bundle_x/**/bundle.js", recursive=True)[0])
RES["bundle"] = BUNDLE; save()
(R_DIR / "package.json").write_text(json.dumps({"name": "bench", "private": True, "dependencies": {
    "remotion": "4.0.545", "@remotion/cli": "4.0.545", "react": "19.3.1", "react-dom": "19.3.1"}}))
step("npm", "npm install --no-audit --no-fund --loglevel=error 2>&1 | tail -5", cwd=R_DIR, timeout=900)
step("browser", "npx remotion browser ensure 2>&1 | tail -3", cwd=R_DIR, timeout=600)

COMP = "ToonPhreak"
CHUNKS = {"street": (400, 519), "vault": (840, 959), "dorm": (1290, 1409)}
STILLS = [450, 900, 1350]


def render(gl, a, b, out, extra="", timeout=5400):
    rc, log, dt = sh(f"npx remotion render {BUNDLE} {COMP} {out} --frames={a}-{b} --gl={gl} {extra} --concurrency={os.cpu_count()} "
                     f"--timeout=240000 --log=verbose 2>&1", cwd=R_DIR, timeout=timeout)
    rend = sorted({l.split("GL_RENDERER=")[1].strip()[:140] for l in log.splitlines() if "GL_RENDERER=" in l})
    n = b - a + 1
    return {"gl": gl, "extra": extra, "frames": f"{a}-{b}", "rc": rc, "seconds": dt, "s_per_frame": round(dt / n, 3),
            "renderer": rend[:2], "tail": "" if rc == 0 else log[-1500:]}


def bench(gl, extra=""):
    out = []
    for name, (a, b) in CHUNKS.items():
        r = render(gl, a, b, f"/kaggle/tmp/{gl}_{name}.mp4", extra); r["chunk"] = name
        out.append(r); RES.setdefault("chunks", []).append(r); save(); print(json.dumps({k: r[k] for k in r if k != 'tail'}), flush=True)
        if r["rc"] != 0:
            break
    for f in STILLS:
        sh(f"npx remotion still {BUNDLE} {COMP} {W}/stills/{gl.replace('-', '_')}{'_t4' if 'T4' in extra else ''}_{f}.png --frame={f} --gl={gl} "
           f"--props='{{\"thumb\": true}}' --timeout=240000 --log=error", cwd=R_DIR, timeout=900)
    return out


if JOB == "cpu":
    sw = bench("swangle"); ae = bench("angle-egl")
    ok = lambda rs: rs and all(r["rc"] == 0 for r in rs)  # noqa: E731
    best = min([g for g, rs in (("swangle", sw), ("angle-egl", ae)) if ok(rs)],
               key=lambda g: sum(r["seconds"] for r in RES["chunks"] if r["gl"] == g and r["rc"] == 0), default=None)
    RES["best_cpu_mode"] = best; save()
    if best:
        r = render(best, 0, 1657, f"{W}/phreak_{best}.mp4", timeout=3 * 3600)
        r["chunk"] = "FULL"; RES["full"] = r; save(); print("FULL", json.dumps({k: r[k] for k in r if k != 'tail'}), flush=True)

if JOB in ("gpu", "gpufull"):
    # 1) give Chrome the T4: the container has CUDA but no NVIDIA graphics libraries, so install the user-space
    #    EGL/GLX/Vulkan libraries of the SAME driver version (no kernel module) and register them with glvnd/Vulkan.
    drv = RES["nvidia"].split(",")[1].strip() if "," in RES["nvidia"] else ""
    RES["driver"] = drv
    urls = [f"https://us.download.nvidia.com/tesla/{drv}/NVIDIA-Linux-x86_64-{drv}.run",
            f"https://us.download.nvidia.com/XFree86/Linux-x86_64/{drv}/NVIDIA-Linux-x86_64-{drv}.run"]
    got = False
    for u in urls:
        rc, _, _ = step(f"download {u.split('/')[3]}", f"curl -fsSL -o /kaggle/tmp/nv.run {u} && ls -la /kaggle/tmp/nv.run", timeout=900)
        if rc == 0:
            got = True; break
    if got:
        step("extract", "cd /kaggle/tmp && rm -rf nv && sh nv.run -x --target nv >/dev/null && ls nv | head -80 | tr '\\n' ' '", timeout=900)
        libs = ["libEGL_nvidia", "libGLESv2_nvidia", "libGLESv1_CM_nvidia", "libGLX_nvidia", "libnvidia-eglcore", "libnvidia-glsi",
                "libnvidia-glcore", "libnvidia-gpucomp", "libnvidia-glvkspirv", "libnvidia-tls", "libnvidia-egl-gbm", "libnvidia-allocator"]
        cmds = ["set -e", "D=/usr/lib/x86_64-linux-gnu", "cd /kaggle/tmp/nv"]
        for l in libs:
            cmds.append(f"for f in {l}.so.{drv}; do [ -f $f ] && cp -f $f $D/ || true; done")
        cmds += [f"cd $D && ln -sf libEGL_nvidia.so.{drv} libEGL_nvidia.so.0 && ln -sf libGLESv2_nvidia.so.{drv} libGLESv2_nvidia.so.2 "
                 f"&& ln -sf libGLX_nvidia.so.{drv} libGLX_nvidia.so.0 && (ln -sf libGLESv1_CM_nvidia.so.{drv} libGLESv1_CM_nvidia.so.1 || true)",
                 "mkdir -p /usr/share/glvnd/egl_vendor.d /etc/vulkan/icd.d",
                 "echo '{\"file_format_version\":\"1.0.0\",\"ICD\":{\"library_path\":\"libEGL_nvidia.so.0\"}}' > /usr/share/glvnd/egl_vendor.d/10_nvidia.json",
                 "echo '{\"file_format_version\":\"1.0.1\",\"ICD\":{\"library_path\":\"libGLX_nvidia.so.0\",\"api_version\":\"1.4.0\"}}' > /etc/vulkan/icd.d/nvidia_icd.json",
                 "ldconfig", "ldconfig -p | grep -E 'EGL_nvidia|GLX_nvidia'", "vulkaninfo --summary 2>&1 | grep -i -E 'deviceName|driverName' | head -6"]
        step("install nvidia gl libs", "\n".join(cmds), timeout=600)
    # 2) which --gl modes now reach the T4? (2-frame renders, read GL_RENDERER)
    tries = [("angle-egl", ""), ("vulkan", ""), ("angle", ""), ("egl", "")] if JOB == "gpu" else [("angle-egl", "")]
    RES["t4_tries"] = []
    for gl, extra in tries:
        r = render(gl, 450, 451, f"/kaggle/tmp/try_{gl}.mp4", extra, timeout=900); r["chunk"] = "try"
        RES["t4_tries"].append(r); save(); print("TRY", json.dumps({k: r[k] for k in r if k != 'tail'}), flush=True)
    t4 = [r for r in RES["t4_tries"] if r["rc"] == 0 and any(("NVIDIA" in x or "T4" in x or "Tesla" in x) for x in r["renderer"])]
    RES["t4_mode"] = t4[0]["gl"] if t4 else None; save()
    if t4 and JOB == "gpu":
        bench(t4[0]["gl"], "")
    if t4 and JOB == "gpufull":
        r = render(t4[0]["gl"], 0, 1657, f"{W}/phreak_t4.mp4", timeout=3600)
        r["chunk"] = "FULL"; RES["full"] = r; save(); print("FULL", json.dumps({k: r[k] for k in r if k != 'tail'}), flush=True)
    # 3) the voice on CUDA: Chatterbox 0.1.7 (as in tools/clone/.venv) in a Python 3.11 env
    ref = glob.glob("/kaggle/input/**/storyteller.wav", recursive=True)
    if ref and JOB == "gpu":
        step("uv", "pip install -q uv && uv venv -q -p 3.11 /kaggle/tmp/cb && uv pip install -q -p /kaggle/tmp/cb chatterbox-tts==0.1.7 setuptools==80.10.2 2>&1 | tail -3", timeout=1500)
        lines = ["This guy blows a toy whistle into a pay phone, and the phone company stops charging him.",
                 "You see, the phone network talked to itself in musical tones.",
                 "They build their own blue boxes, and sell them for a hundred and fifty bucks each."]
        (W / "voice").mkdir(exist_ok=True)
        code = f"""
import time, json, torch, torchaudio
from chatterbox.tts import ChatterboxTTS
t=time.time(); m=ChatterboxTTS.from_pretrained(device='cuda'); load=time.time()-t
out=[]
for i,txt in enumerate({lines!r}):
    for k in range(2):
        torch.manual_seed(7000+i*31+k*7); t=time.time()
        w=m.generate(txt, audio_prompt_path={ref[0]!r}, exaggeration=0.72, cfg_weight=0.32)
        torch.cuda.synchronize(); dt=time.time()-t
        torchaudio.save(f'/kaggle/working/voice/line{{i}}_t{{k}}.wav', w, m.sr)
        out.append({{'line':i,'take':k,'seconds':round(dt,1),'audio_s':round(w.shape[-1]/m.sr,2)}})
print('VOICE='+json.dumps({{'load_s':round(load,1),'takes':out}}))
"""
        (W / "voice_bench.py").write_text(code)
        rc, out, dt = step("voice", "/kaggle/tmp/cb/bin/python /kaggle/working/voice_bench.py 2>&1 | grep -v Sampling | tail -20", timeout=1800, keep=4000)
        m = re.search(r"VOICE=(\{.*\})", out)
        RES["voice"] = json.loads(m.group(1)) if m else None; save()

shutil.rmtree(R_DIR / "node_modules", ignore_errors=True)
save(); print("DONE", json.dumps({k: v for k, v in RES.items() if k not in ("steps",)})[:3000], flush=True)
