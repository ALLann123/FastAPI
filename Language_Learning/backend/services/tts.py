#!/usr/bin/python3
import io
import wave
import numpy as np
from piper import PiperVoice
from piper.config import SynthesisConfig
import config

_voice=None
_syn_config=None

def load_voice()-> None:
    global _voice, _syn_config
    _voice=PiperVoice.load(config.PIPER_MODEL_PATH)
    _syn_config=SynthesisConfig(
        length_scale=config.SPEECH_SPEED,
        noise_scale=config.NOISE_SCALE,
        noise_w_scale=config.NOISE_W_SCALE,
        volume=config.VOLUME,
    )

def is_loaded()->bool:
    return _voice is not None

def synthesize_wav(text: str)-> bytes:
    if _voice is None:
        raise RuntimeError("Piper voice is not loaded")

    if not text or not text.strip():
        raise ValueError("Text is empty")

    # Piper yields the audio in small chunks. Collect them all
    chunks=[]
    for chunk in _voice.synthesize(text, syn_config=_syn_config):
        chunks.append(np.frombuffer(chunk.audio_int16_bytes, dtype=np.int16))

    audio=np.concatenate(chunks)

    # Wrap the raw samples in a WAV container, held in memory
    buffer=io.BytesIO()

    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)        #mono
        wav_file.setsampwidth(2)        #16-bit=2bytes
        wav_file.setframerate(_voice.config.sample_rate)
        wav_file.writeframes(audio.tobytes())

    return buffer.getvalue()
