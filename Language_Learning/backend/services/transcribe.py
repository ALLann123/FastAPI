#!/usr/bin/python3
from services import transcribe_sherpa, transcribe_vosk

DEFAULT_ENGINE="vosk"
ENGINES=("vosk", "sherpa")

def transcribe(audio_bytes: bytes, engine: str=DEFAULT_ENGINE)->str:
    if engine=="vosk":
        return transcribe_vosk.transcribe(audio_bytes)

    if engine=="sherpa":
        return transcribe_sherpa.transcribe(audio_bytes)

    raise ValueError(f"Unknow engine '{engine};, Choose from {ENGINES}")

