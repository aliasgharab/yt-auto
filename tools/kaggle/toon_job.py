# yt-auto toon job on Kaggle's free T4. Pushed by src/yt_auto/toon_kaggle.py, which fills JOB and NONCE below and
# uploads the inputs as a private dataset (job.json carries the same nonce, so a stale dataset version is caught).
#   JOB = "voice":  Chatterbox 0.1.7 on CUDA in a Python 3.11 uv env (+ setuptools==80.10.2 for the watermark module),
#                   run through film/scripts/toon_voice.py: a few takes per line, each checked by Whisper, extra rounds
#                   of takes for lines no take passed, silence-only trims, compression, -16 LUFS, word timings.
#   JOB = "render": give Chrome the T4 (NVIDIA's EGL/GLX/Vulkan user-space libraries of the running driver: the
#                   container only mounts CUDA), probe `--gl=angle-egl` and read GL_RENDERER, then render the whole
#                   composition from the prebuilt Remotion bundle. If the probe doesn't draw on the T4 the job stops
#                   (no llvmpipe render on GPU quota): the pipeline renders on its own runner instead.
# Outputs (in /kaggle/working): results.json always; voice/<slug>.{wav,json,words.json} + voice.log, or raw.mp4 + render.log.
# The recipe and its measurements: docs/toon-format.md section 3 and tools/kaggle/toon_bench.py.
JOB = "__JOB__"
NONCE = "__NONCE__"
import glob, json, os, pathlib, shutil, subprocess, time

# Paths: Kaggle's by default; tools/modal/toon_app.py runs this same script in a Modal T4 container and points them elsewhere.
W = pathlib.Path(os.environ.get("TOON_JOB_OUT", "/kaggle/working"))
TMP = pathlib.Path(os.environ.get("TOON_JOB_TMP", "/kaggle/tmp"))
IN_ROOT = os.environ.get("TOON_JOB_IN", "/kaggle/input")
W.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)
RES = {"job": JOB, "nonce": NONCE, "ok": False, "steps": []}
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


def fail(msg):
    RES["error"] = msg
    save()
    print("ERROR", msg, flush=True)
    raise SystemExit(0)          # a clean exit: the host reads results.json and decides (fallback)


def inputs():
    """The dataset folder holding job.json (mount paths differ between Kaggle versions)."""
    for p in glob.glob(f"{IN_ROOT}/**/job.json", recursive=True):
        spec = json.loads(pathlib.Path(p).read_text())
        if spec.get("nonce") == NONCE:
            return pathlib.Path(p).parent, spec
        RES["stale_nonce"] = spec.get("nonce")
    fail(f"no job.json with this job's nonce in {IN_ROOT} (stale dataset version?)")


RES["nvidia"] = sh("nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader")[1].strip()[-300:]
RES["cpus"] = os.cpu_count()
save()
print(json.dumps(RES), flush=True)
IN, SPEC = inputs()
SLUG = SPEC["slug"]
RES["slug"] = SLUG
if "T4" not in RES["nvidia"]:
    fail(f"no T4 in this session: {RES['nvidia']!r}")


# ---------------------------------------------------------------- voice
def voice():
    step("ffmpeg", "which ffmpeg || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null 2>&1); ffmpeg -version | head -1", timeout=900)
    cb = TMP / "cb"
    py = str(cb / "bin/python")
    if not os.path.exists(py):      # the Modal image ships this env prebuilt
        rc, _, _ = step("uv env", f"pip install -q uv && uv venv -q -p 3.11 {cb} && uv pip install -q -p {cb} "
                        "chatterbox-tts==0.1.7 setuptools==80.10.2 faster-whisper soundfile 2>&1 | tail -3", timeout=1800)
        if rc != 0:
            fail("could not build the Chatterbox env")
    # the repo subset toon_voice.py expects (it finds clone_tts.py, the reference and yt_auto.captions by path)
    repo = TMP / "repo"
    for rel, name in [("film/scripts/toon_voice.py", "toon_voice.py"), ("tools/clone/clone_tts.py", "clone_tts.py"),
                      (f"film/narration/{SLUG}.json", "narration.json"), ("src/yt_auto/captions.py", "captions.py"),
                      (SPEC["ref"], "storyteller.wav")]:
        dst = repo / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(IN / name, dst)
    (repo / "src/yt_auto/__init__.py").write_text("")
    env = {**os.environ, "TOON_VOICE_DEVICE": "cuda", "TOON_VOICE_PYTHON": py, "PYTHONUNBUFFERED": "1"}
    rc, out, dt = step("toon_voice", f"{py} {repo}/film/scripts/toon_voice.py {SLUG} --takes {SPEC.get('takes', 3)} "
                       f"--retake-rounds {SPEC.get('retake_rounds', 2)}", timeout=3600, keep=3000, env=env)
    out = "\n".join(ln for ln in out.replace("\r", "\n").splitlines() if ln.strip() and "it/s]" not in ln and "Sampling" not in ln)
    RES["steps"][-1]["tail"] = out[-3000:]
    (W / "voice.log").write_text(out[-60000:])
    dst = W / "voice"
    dst.mkdir(exist_ok=True)
    got = []
    for ext in ("wav", "json", "words.json"):
        f = repo / "film/public/voice" / f"{SLUG}.{ext}"
        if f.exists():
            shutil.copy(f, dst / f.name)
            got.append(f.name)
    rep = repo / "out/voice" / SLUG / "report.json"
    if rep.exists():
        RES["report"] = json.loads(rep.read_text())
    RES["files"] = got
    RES["voice_seconds"] = dt
    if rc != 0 or len(got) < 3:
        fail(f"toon_voice.py failed (rc {rc}): {out[-800:]}")
    RES["ok"] = True
    save()


# ---------------------------------------------------------------- render
def install_nvidia_gl(drv):
    """NVIDIA's user-space GL libraries of the SAME driver version (no kernel module), registered with glvnd/Vulkan."""
    urls = [f"https://us.download.nvidia.com/tesla/{drv}/NVIDIA-Linux-x86_64-{drv}.run",
            f"https://us.download.nvidia.com/XFree86/Linux-x86_64/{drv}/NVIDIA-Linux-x86_64-{drv}.run"]
    for u in urls:
        rc, _, _ = step(f"download {u.split('/')[3]}", f"curl -fsSL -o {TMP}/nv.run {u} && ls -la {TMP}/nv.run", timeout=900)
        if rc == 0:
            break
    else:
        return False
    step("extract", f"cd {TMP} && rm -rf nv && sh nv.run -x --target nv >/dev/null && ls nv | wc -l", timeout=900)
    libs = ["libEGL_nvidia", "libGLESv2_nvidia", "libGLESv1_CM_nvidia", "libGLX_nvidia", "libnvidia-eglcore", "libnvidia-glsi",
            "libnvidia-glcore", "libnvidia-gpucomp", "libnvidia-glvkspirv", "libnvidia-tls", "libnvidia-egl-gbm", "libnvidia-allocator"]
    cmds = ["set -e", "D=/usr/lib/x86_64-linux-gnu", f"cd {TMP}/nv"]
    cmds += [f"for f in {lib}.so.{drv}; do [ -f $f ] && cp -f $f $D/ || true; done" for lib in libs]
    cmds += [f"cd $D && ln -sf libEGL_nvidia.so.{drv} libEGL_nvidia.so.0 && ln -sf libGLESv2_nvidia.so.{drv} libGLESv2_nvidia.so.2 "
             f"&& ln -sf libGLX_nvidia.so.{drv} libGLX_nvidia.so.0 && (ln -sf libGLESv1_CM_nvidia.so.{drv} libGLESv1_CM_nvidia.so.1 || true)",
             "ldconfig", "ldconfig -p | grep -E 'EGL_nvidia|GLX_nvidia'"]
    rc, _, _ = step("install nvidia gl libs", "\n".join(cmds), timeout=600)
    if rc != 0:
        return False
    # Register them with glvnd (EGL) and the Vulkan loader. Kaggle: the system folders. Modal mounts those read-only,
    # so there the files go to TMP and the loaders are pointed at them by env (inherited by npx/Chrome below).
    egl = '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}'
    vk = '{"file_format_version":"1.0.1","ICD":{"library_path":"libGLX_nvidia.so.0","api_version":"1.4.0"}}'
    try:
        for d, f, body in (("/usr/share/glvnd/egl_vendor.d", "10_nvidia.json", egl), ("/etc/vulkan/icd.d", "nvidia_icd.json", vk)):
            os.makedirs(d, exist_ok=True)
            pathlib.Path(d, f).write_text(body)
        RES["gl_vendor"] = "system"
    except OSError:
        reg = TMP / "glreg"
        reg.mkdir(exist_ok=True)
        (reg / "10_nvidia.json").write_text(egl)
        (reg / "nvidia_icd.json").write_text(vk)
        os.environ["__EGL_VENDOR_LIBRARY_FILENAMES"] = str(reg / "10_nvidia.json")
        os.environ["VK_ICD_FILENAMES"] = str(reg / "nvidia_icd.json")
        RES["gl_vendor"] = "env"
    save()
    return True


def gl_renderers(log):
    return sorted({ln.split("GL_RENDERER=")[1].strip()[:160] for ln in log.splitlines() if "GL_RENDERER=" in ln})


def render():
    step("apt", "apt-get update -qq && apt-get install -y -qq libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 "
         "libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libasound2 libpango-1.0-0 libcairo2 libvulkan1 "
         "libegl1 libglvnd0 >/dev/null 2>&1; echo apt=$?", timeout=900)
    drv = RES["nvidia"].split(",")[1].strip() if "," in RES["nvidia"] else ""
    RES["driver"] = drv
    if not drv or not install_nvidia_gl(drv):
        fail(f"could not install NVIDIA's GL libraries for driver {drv!r}")
    # the bundle: a folder with index.html + bundle.js, or an archive of one
    cands = [os.path.dirname(c) for c in glob.glob(str(IN / "**/index.html"), recursive=True)
             if os.path.exists(os.path.join(os.path.dirname(c), "bundle.js"))]
    if not cands:
        arcs = glob.glob(str(IN / "**/bundle.tar"), recursive=True) + glob.glob(str(IN / "**/bundle.zip"), recursive=True)
        if not arcs:
            fail("no Remotion bundle in the dataset")
        shutil.unpack_archive(arcs[0], str(TMP / "bundle_x"))
        cands = [os.path.dirname(p) for p in glob.glob(str(TMP / "bundle_x/**/bundle.js"), recursive=True)]
    bundle = cands[0]
    r_dir = TMP / "r"
    r_dir.mkdir(exist_ok=True)
    ver = SPEC.get("remotion", "4.0.545")
    (r_dir / "package.json").write_text(json.dumps({"name": "toon-render", "private": True, "dependencies": {
        "remotion": ver, "@remotion/cli": ver, "react": SPEC.get("react", "19.3.1"), "react-dom": SPEC.get("react", "19.3.1")}}))
    step("npm", "npm install --no-audit --no-fund --loglevel=error 2>&1 | tail -5", cwd=r_dir, timeout=900)
    step("browser", "npx remotion browser ensure 2>&1 | tail -3", cwd=r_dir, timeout=600)
    comp, conc = SPEC["comp"], SPEC.get("concurrency") or os.cpu_count()
    # probe: two frames, read which GPU drew them
    rc, log, dt = sh(f"npx remotion render {bundle} {comp} {TMP}/probe.mp4 --frames=0-1 --gl=angle-egl --timeout=240000 "
                     f"--log=verbose 2>&1", cwd=r_dir, timeout=900)
    RES["probe"] = {"rc": rc, "seconds": dt, "renderer": gl_renderers(log), "tail": "" if rc == 0 else log[-1500:]}
    save()
    if rc != 0 or not any(("T4" in r or "NVIDIA" in r) for r in RES["probe"]["renderer"]):
        fail(f"Chrome is not drawing on the T4: {RES['probe']['renderer']}")
    frames = f" --frames={SPEC['frames']}" if SPEC.get("frames") else ""
    out = W / "raw.mp4"
    rc, log, dt = sh(f"npx remotion render {bundle} {comp} {out}{frames} --gl=angle-egl --concurrency={conc} --crf=16 "
                     f"--timeout=240000 --log=verbose 2>&1", cwd=r_dir, timeout=int(SPEC.get("timeout_s", 4200)))
    rend = gl_renderers(log)
    (W / "render.log").write_text("\n".join(f"GL_RENDERER={r}" for r in rend) + "\n...\n"
                                  + "\n".join(ln for ln in log.splitlines()[-200:] if "Sampling" not in ln))
    RES["render"] = {"rc": rc, "seconds": dt, "renderer": rend}
    if rc != 0 or not out.exists():
        fail(f"render failed (rc {rc}): {log[-1200:]}")
    if not rend or not all(("T4" in r or "NVIDIA" in r) for r in rend):
        out.unlink(missing_ok=True)
        fail(f"some tabs did not draw on the T4: {rend}")
    RES["ok"] = True
    save()


try:
    voice() if JOB == "voice" else render() if JOB == "render" else fail(f"unknown job {JOB!r}")
finally:
    shutil.rmtree(TMP / "r" / "node_modules", ignore_errors=True)
    save()
    print("DONE", json.dumps({k: v for k, v in RES.items() if k != "steps"})[:3000], flush=True)
