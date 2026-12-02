#!/usr/bin/python3
import json
from vosk import KaldiRecognizer, Model
import config
from services.audio_utils import to_pcm_16k_mono


_model=None

def load_model()-> None:
    global _model
    try:
        _model=Model(config.VOSK_MODEL_PATH)
    except Exception as e:
        raise RuntimeError(
            f"Download the Vosk model and unpack it as '{config.VOSK_MODEL_PATH}'"
        ) from e

def is_loaded()-> bool:
    return _model is not None

def transcribe(audio_bytes:bytes)-> str:
    if _model is None:
        raise RuntimeError("Vosk model is not loaded")

    pcm=to_pcm_16k_mono(audio_bytes)

    # One recognizer per request)(Stores the state of ONE transcription)
    # The heavy model is shared
    recognizer=KaldiRecognizer(_model, config.VOSK_SAMPLE_RATE)

    pieces=[]
    block=8000
    for start in range(0, len(pcm), block):
        # True means "a full phrase was finished"
        if recognizer.AcceptWaveform(pcm[start:start + block]):
            text = json.loads(recognizer.Result()).get("text", "")
            if text:
                pieces.append(text)

    # Whatever is left a the end of the recording
    final=json.loads(recognizer.FinalResult()).get("text", "")
    if final:
        pieces.append(final)

    return " ".join(pieces).strip()

