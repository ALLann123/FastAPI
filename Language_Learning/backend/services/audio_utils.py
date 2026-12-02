#!/usr/bin/python3
import subprocess

def _run_ffmpeg(audio_bytes: bytes, output_args:list[str])->bytes:
    command=["ffmpeg", "-i", "pipe:0", *output_args, "pipe:1", "-loglevel", "error"]

    try:
        result=subprocess.run(
            command, input=audio_bytes, capture_output=True,check=True
        )

    except FileNotFoundError:
        raise RuntimeError("ffmpeg is not installed or not on your PATH")

    except subprocess.CalledProcessError as e:
        raise ValueError(f"Could not read audio: {e.stderr.decode(errors='ignore')}")

    return result.stdout

def to_pcm_16k_mono(audio_bytes: bytes) -> bytes:
    """Any audio -> raw 16-bit, 16 kHz, mono samples (for Vosk and sherpa)."""
    return _run_ffmpeg(audio_bytes, ["-f", "s16le", "-acodec", "pcm_s16le",
                                     "-ar", "16000", "-ac", "1"])

