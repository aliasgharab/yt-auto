# yt-auto toon job on a Modal T4: the same tools/kaggle/toon_job.py, run in a Modal container instead of a Kaggle kernel.
# Driven by src/yt_auto/toon_modal.py:
#   modal run tools/modal/toon_app.py --script job.py --inp inputs.tar --out outputs.tar
# inputs.tar = the job's files + job.json (nonce); outputs.tar = results.json + voice/* or raw.mp4 + logs.
# Cost: T4 $0.000150/s (~$0.54/h) billed only while the function runs; the container is gone after each call.
# The image (Chatterbox env, Node, Chrome libs, Remotion) is built once and cached by Modal.
import io
import os
import pathlib
import subprocess
import tarfile

import modal

REMOTION = "4.0.545"
REACT = "19.3.1"
JOB_DIR = "/opt/job"

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "curl", "ca-certificates", "xz-utils", "kmod", "libnss3", "libatk1.0-0", "libatk-bridge2.0-0",
                 "libcups2", "libdrm2", "libxkbcommon0", "libxcomposite1", "libxdamage1", "libxfixes3", "libxrandr2",
                 "libgbm1", "libasound2", "libpango-1.0-0", "libcairo2", "libvulkan1", "libegl1", "libglvnd0")
    .run_commands(
        "curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y -qq nodejs",
        # the voice env toon_job.py would otherwise build on every run (it skips the build when this python exists)
        f"pip install -q uv && uv venv -q -p 3.11 {JOB_DIR}/tmp/cb && uv pip install -q -p {JOB_DIR}/tmp/cb "
        "chatterbox-tts==0.1.7 setuptools==80.10.2 faster-whisper soundfile",
        # the render deps toon_job.py installs into TMP/r (npm install is then a no-op unless the versions moved)
        f"mkdir -p {JOB_DIR}/tmp/r && cd {JOB_DIR}/tmp/r && "
        f"echo '{{\"name\":\"toon-render\",\"private\":true,\"dependencies\":{{\"remotion\":\"{REMOTION}\","
        f"\"@remotion/cli\":\"{REMOTION}\",\"react\":\"{REACT}\",\"react-dom\":\"{REACT}\"}}}}' > package.json && "
        "npm install --no-audit --no-fund --loglevel=error && npx remotion browser ensure",
    )
)

app = modal.App("yt-auto-toon", image=image)


@app.function(gpu="T4", timeout=100 * 60, max_containers=1)
def run(script: str, inputs: bytes) -> bytes:
    """Unpack the inputs, run toon_job.py on the T4, return its output folder as a tar (results.json always)."""
    base = pathlib.Path(JOB_DIR)
    inp, out = base / "input", base / "out"
    inp.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(inputs)) as t:
        t.extractall(inp, filter="data")
    (base / "job.py").write_text(script)
    env = {**os.environ, "TOON_JOB_IN": str(inp), "TOON_JOB_OUT": str(out), "TOON_JOB_TMP": str(base / "tmp"),
           "PYTHONUNBUFFERED": "1", "TOON_JOB_HOST": "modal"}
    subprocess.run(["python", str(base / "job.py")], env=env, check=False)
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as t:
        t.add(out, arcname=".")
    return buf.getvalue()


@app.local_entrypoint()
def main(script: str, inp: str, out: str):
    data = run.remote(pathlib.Path(script).read_text(), pathlib.Path(inp).read_bytes())
    pathlib.Path(out).write_bytes(data)
    print(f"modal toon job: {len(data) / 1e6:.1f} MB of output")
