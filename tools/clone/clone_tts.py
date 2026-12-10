"""Batch zero-shot voice cloning with Chatterbox (runs in tools/clone/.venv).
usage: clone_tts.py jobs.json   where jobs = [{"text", "ref", "out", "exaggeration"?, "cfg_weight"?, "seed"?}]
CLONE_DEVICE=cuda only inside a Kaggle job (film/scripts/toon_voice.py sets it there); the default is the CPU."""
import json, os, sys, time
import torch, torchaudio
from chatterbox.tts import ChatterboxTTS

torch.set_num_threads(int(os.environ.get("CLONE_THREADS") or os.cpu_count() or 4))
jobs = json.load(open(sys.argv[1]))
device = os.environ.get("CLONE_DEVICE") or "cpu"
if device != "cpu" and not torch.cuda.is_available():
    raise SystemExit(f"CLONE_DEVICE={device} but torch sees no CUDA device")
model = ChatterboxTTS.from_pretrained(device=device)
for j in jobs:
    t0 = time.time()
    if "seed" in j:
        torch.manual_seed(j["seed"])
    wav = model.generate(j["text"], audio_prompt_path=j["ref"],
                         exaggeration=j.get("exaggeration", 0.5), cfg_weight=j.get("cfg_weight", 0.5))
    torchaudio.save(j["out"], wav, model.sr)
    print(f"{time.time() - t0:5.1f}s  {wav.shape[-1] / model.sr:4.1f}s audio  {j['out']}", flush=True)
