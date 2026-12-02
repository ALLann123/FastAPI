import threading
from pathlib import Path

import numpy as np
import sherpa_onnx
from huggingface_hub import snapshot_download

import config
from services.audio_utils import to_pcm_16k_mono

_recognizer = None

# The recognizer is shared by all requests. A lock makes sure two requests
# never decode at the exact same moment (the safe, beginner-friendly choice).
_lock = threading.Lock()


def load_model() -> None:
    """Download (first run only) and load the model ONCE at startup."""
    global _recognizer

    # snapshot_download saves the files in a cache folder and returns its path.
    # On later runs it finds them there and does not download again.
    model_dir = Path(
        snapshot_download(
            config.SHERPA_REPO_ID,
            allow_patterns=["*.onnx", "tokens.txt"],
        )
    )

    _recognizer = sherpa_onnx.OnlineRecognizer.from_transducer(
        tokens=str(model_dir / "tokens.txt"),
        encoder=str(model_dir / "encoder.onnx"),
        decoder=str(model_dir / "decoder.onnx"),
        joiner=str(model_dir / "joiner.onnx"),
        num_threads=config.SHERPA_NUM_THREADS,
        sample_rate=config.SHERPA_SAMPLE_RATE,
        feature_dim=80,
        decoding_method="greedy_search",
        provider="cpu",
        # We always process a whole recording, so no endpoint detection.
        enable_endpoint_detection=False,
    )


def is_loaded() -> bool:
    return _recognizer is not None


def _decode_ready(stream) -> None:
    """Keep decoding while the recognizer has enough audio to work on."""
    while _recognizer.is_ready(stream):
        _recognizer.decode_stream(stream)


def _result_text(stream) -> str:
    # Newer sherpa-onnx returns a str, older versions return an object with .text
    result = _recognizer.get_result(stream)
    return (result if isinstance(result, str) else result.text).strip()


def transcribe(audio_bytes: bytes) -> str:
    if _recognizer is None:
        raise RuntimeError("sherpa-onnx model is not loaded")

    # 1. Any format -> raw 16 kHz mono 16-bit bytes (same helper Vosk uses)
    pcm = to_pcm_16k_mono(audio_bytes)

    # 2. sherpa wants floats between -1.0 and 1.0, not 16-bit integers.
    #    int16 ranges from -32768 to 32767, so dividing by 32768 rescales it.
    samples = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0

    with _lock:
        # A stream holds the state of ONE transcription (like a Vosk recognizer)
        stream = _recognizer.create_stream()
        stream.accept_waveform(config.SHERPA_SAMPLE_RATE, samples)

        # Add a little silence at the end so the LAST word is emitted
        tail = np.zeros(int(0.66 * config.SHERPA_SAMPLE_RATE), dtype=np.float32)
        stream.accept_waveform(config.SHERPA_SAMPLE_RATE, tail)

        stream.input_finished()   # "no more audio is coming"
        _decode_ready(stream)
        return _result_text(stream)