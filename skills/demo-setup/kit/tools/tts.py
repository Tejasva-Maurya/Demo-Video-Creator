"""Local voiceover with Kokoro (no network). Phrase-by-phrase, so caption timings are exact.

Input:  a narration JSON like scripts/<video>.json
        {"voice": "am_michael", "speed": 1.0, "scenes": [{"id": "hook", "phrases": ["...", "..."]}, ...]}
Output: studio/public/vo/<video>/<scene>.wav  (one file per scene, phrases joined with short gaps)
        studio/public/vo/<video>/timings.json  (scene durations + per-phrase start/end, for captions)

Usage:  <python> -I tools/tts.py scripts/<id>.json   (python from demo.config.json paths.python or .venv-tts)
Voice:  the script's "voice"; if missing, demo.config.json voices.story / voices.features / voices.teaser by the file
        name (…-story / …-features / …-teaser), else am_michael.
Model files expected in assets/kokoro/: kokoro-v1.0.onnx and voices-v1.0.bin
"""

from __future__ import annotations

import sys as _sys

_sys.dont_write_bytecode = True  # never leave __pycache__ in the workspace or a tool repo

import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# Windows consoles default to a legacy code page and `-I` ignores PYTHONIOENCODING: force UTF-8 output.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

ROOT = Path(os.environ.get("DEMO_WORKSPACE") or Path(__file__).resolve().parents[1])
MODEL_DIR = ROOT / "assets" / "kokoro"
PHRASE_GAP_S = 0.18  # breath between phrases
SCENE_TAIL_S = 0.35  # silence at the end of each scene


# Spoken forms for names and acronyms the phonemizer would read as one odd word. Audio only: captions keep the
# script's spelling, and the phrase timings still belong to the original text.
SAY = {
    # Defaults: names that run together and acronyms. Extend per project in scripts/pronunciations.json
    # ({"MyTool": "My Tool", "SDK": "S D K"}); those entries override these.
    "LLD": "L L D",
    "BRS": "B R S",
    "MCP": "M C P",
    "CSV": "C S V",
    "API": "A P I",
    "APIs": "A P Is",
    "CV": "C V",
    "SDK": "S D K",
    "UI": "U I",
    "Jira": "Jeera",
}
_extra = ROOT / "scripts" / "pronunciations.json"
if _extra.exists():
    SAY.update(json.loads(_extra.read_text(encoding="utf-8")))


# Symbols the phonemizer spells out or skips. A safety net only: tools/review.mjs warns about them so the script can
# say them properly ("fifty percent", "about a thousand euros"). Emoji are dropped.
SYMBOLS = [
    (r"\s*→\s*", " to "), (r"\s*←\s*", " from "), (r"≈\s*", "about "), (r"\s*&\s*", " and "), (r"(\d)\s*%", r"\1 percent"),
    (r"(\d)\s*[—–-]\s*(\d)", r"\1 to \2"), (r"\s*[—–]\s*", ", "), (r"\s+\+\s+", " plus "), (r"~\s*(?=\d)", "about "), (r"\s*×\s*", " times "),
]
EMOJI = "[\U0001F000-\U0001FAFF☀-➿️‍]"


def spoken(text: str) -> str:
    import re

    text = re.sub(EMOJI, "", text)
    for pattern, say in SYMBOLS:
        text = re.sub(pattern, say, text)
    for word, say in SAY.items():
        text = re.sub(rf"\b{re.escape(word)}\b", say, text)
    return re.sub(r"\s{2,}", " ", text).strip()


_ONNX_TO_NUMPY = {"tensor(float)": np.float32, "tensor(int32)": np.int32, "tensor(int64)": np.int64}


def _match_input_types(kokoro: Kokoro) -> None:
    """kokoro-onnx 0.4.7 sends `speed` as int32 to every model with an `input_ids` input, but some exports of
    kokoro-v1.0.onnx expect float32. Cast each input to the dtype the loaded model declares (library unmodified)."""
    expected = {i.name: _ONNX_TO_NUMPY.get(i.type) for i in kokoro.sess.get_inputs()}
    original_run = kokoro.sess.run

    def run(output_names, inputs, *args, **kwargs):
        fixed = {k: (np.asarray(v).astype(expected[k]) if expected.get(k) is not None else v) for k, v in inputs.items()}
        return original_run(output_names, fixed, *args, **kwargs)

    kokoro.sess.run = run


def default_voice(video_id: str) -> str:
    """Fallback voice from demo.config.json `voices`, picked by the script's kind (story / features / teaser)."""
    try:
        voices = json.loads((ROOT / "demo.config.json").read_text(encoding="utf-8")).get("voices", {})
    except (OSError, ValueError):
        voices = {}
    for kind in ("story", "features", "teaser"):
        if video_id.endswith(f"-{kind}") and voices.get(kind):
            return voices[kind]
    return "am_michael"


def main(script_path: str) -> None:
    script_file = Path(script_path).resolve()
    script = json.loads(script_file.read_text(encoding="utf-8"))
    video_id = script_file.stem
    voice = script.get("voice") or default_voice(video_id)
    speed = float(script.get("speed", 1.0))

    kokoro = Kokoro(str(MODEL_DIR / "kokoro-v1.0.onnx"), str(MODEL_DIR / "voices-v1.0.bin"))
    _match_input_types(kokoro)
    out_dir = ROOT / "studio" / "public" / "vo" / video_id
    out_dir.mkdir(parents=True, exist_ok=True)

    timings: dict = {"video": video_id, "voice": voice, "scenes": []}
    for scene in script["scenes"]:
        chunks: list[np.ndarray] = []
        phrases_meta = []
        t = 0.0
        sample_rate = 24000
        for phrase in scene["phrases"]:
            samples, sample_rate = kokoro.create(spoken(phrase), voice=voice, speed=speed, lang="en-us")
            dur = len(samples) / sample_rate
            phrases_meta.append({"text": phrase, "start": round(t, 3), "end": round(t + dur, 3)})
            gap = np.zeros(int(PHRASE_GAP_S * sample_rate), dtype=samples.dtype)
            chunks += [samples, gap]
            t += dur + PHRASE_GAP_S
        chunks.append(np.zeros(int(SCENE_TAIL_S * sample_rate), dtype=np.float32))
        audio = np.concatenate(chunks) if chunks else np.zeros(1, dtype=np.float32)
        wav = out_dir / f"{scene['id']}.wav"
        sf.write(wav, audio, sample_rate)
        duration = len(audio) / sample_rate
        timings["scenes"].append(
            {"id": scene["id"], "file": f"vo/{video_id}/{wav.name}", "duration": round(duration, 3), "phrases": phrases_meta}
        )
        print(f"{video_id}/{scene['id']}: {duration:.1f}s, {len(phrases_meta)} phrases")

    (out_dir / "timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")
    total = sum(s["duration"] for s in timings["scenes"])
    print(f"Total narration: {total:.1f}s -> {out_dir}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
