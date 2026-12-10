#!/usr/bin/env bash
# Benchmark toon rendering (and the Chatterbox voice) on Kaggle with the reference Short, from the command line.
#   tools/kaggle/toon_bench.sh push cpu        # CPU job: --gl=swangle vs --gl=angle-egl (llvmpipe), stills, full render
#   tools/kaggle/toon_bench.sh push gpu        # T4 job: give Chrome the T4, time the chunks, time the voice on CUDA
#   tools/kaggle/toon_bench.sh push gpufull    # T4 job: the whole Short on the T4, saved as phreak_t4.mp4
#   tools/kaggle/toon_bench.sh status gpu | fetch gpu DIR
# Each push first uploads a fresh Remotion bundle of film/ (+ the storyteller voice reference) as the private
# dataset <user>/yt-auto-toon-bench. Needs the `kaggle` CLI and a token (see tools/rvc/kaggle_run.sh).
# Results (docs/toon-format.md section 3): the T4 renders WebGL once the job installs NVIDIA's EGL/GLX/Vulkan
# user-space libraries of the running driver version (the container only mounts CUDA); then --gl=angle-egl.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; HERE="$(cd "$(dirname "$0")" && pwd)"
K="${KAGGLE:-$(command -v kaggle || echo "$HOME/.local/bin/kaggle")}"
U="${KAGGLE_USER:-$(python3 -c "import json,os;print(json.load(open(os.path.expanduser('~/.kaggle/kaggle.json')))['username'])" 2>/dev/null || echo kernelkids)}"
WORK="${TMPDIR:-/tmp}/yt-auto-toon-bench"; mkdir -p "$WORK"
job="${2:-gpu}"; kid="$U/yt-auto-toon-bench-$([ "$job" = cpu ] && echo cpu || echo gpu)"
case "${1:-}" in
  status) "$K" kernels status "$kid"; exit ;;
  fetch)  mkdir -p "${3:-$WORK/out}"; "$K" kernels output "$kid" -p "${3:-$WORK/out}"; exit ;;
  push) ;;
  *) sed -n 2,9p "$0"; exit 1 ;;
esac
rm -rf "$WORK/ds" "$WORK/k" && mkdir -p "$WORK/ds" "$WORK/k"
(cd "$ROOT/film" && npx remotion bundle src/index.ts --out-dir "$WORK/ds/bundle" --log=error)
cp "$ROOT/film/tools/voice/refs/storyteller.wav" "$WORK/ds/"
echo "{\"title\": \"yt-auto-toon-bench\", \"id\": \"$U/yt-auto-toon-bench\", \"licenses\": [{\"name\": \"CC0-1.0\"}]}" > "$WORK/ds/dataset-metadata.json"
if "$K" datasets status "$U/yt-auto-toon-bench" >/dev/null 2>&1; then
  "$K" datasets version -p "$WORK/ds" -m "bundle $(git -C "$ROOT" rev-parse --short HEAD)" --dir-mode zip
else
  "$K" datasets create -p "$WORK/ds" --dir-mode zip
fi
until "$K" datasets status "$U/yt-auto-toon-bench" 2>&1 | grep -q ready; do sleep 10; done
sed "s/__JOB__/$job/" "$HERE/toon_bench.py" > "$WORK/k/bench.py"
gpu=$([ "$job" = cpu ] && echo false || echo true)
cat > "$WORK/k/kernel-metadata.json" <<META
{"id": "$kid", "title": "$(basename "$kid")", "code_file": "bench.py", "language": "python", "kernel_type": "script",
 "is_private": true, "enable_gpu": $gpu, "enable_tpu": false, "enable_internet": true,
 "dataset_sources": ["$U/yt-auto-toon-bench"], "kernel_sources": [], "competition_sources": [], "model_sources": []$([ "$gpu" = true ] && echo ', "machine_shape": "NvidiaTeslaT4"')}
META
"$K" kernels push -p "$WORK/k"
