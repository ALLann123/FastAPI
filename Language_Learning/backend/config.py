#!/usr/bin/python3
import os
from dotenv import load_dotenv

# Read the .env file and put its value into os.environ
load_dotenv(override=True)


# ----------Piper(text-to-speech)-------------
PIPER_MODEL_PATH=os.environ.get(
    "PIPER_MODEL_PATH", "piper_voices/de_DE-thorsten-medium.onnx"
)

SPEECH_SPEED = 1.20
NOISE_SCALE = 0.667
NOISE_W_SCALE = 0.8
VOLUME = 1.0


#-----------------vOSK---------------
VOSK_MODEL_PATH=os.environ.get("VOSK_MODEL_PATH", "vosk-model-small-de-0.15")
VOSK_SAMPLE_RATE=16000


#------------Sherpa-onnx(Kroko German)----------------
SHERPA_REPO_ID = os.environ.get(
    "SHERPA_REPO_ID", "csukuangfj/sherpa-onnx-streaming-zipformer-de-kroko-2025-08-06"
)
SHERPA_SAMPLE_RATE = 16000   # the model expects 16 kHz mono
SHERPA_NUM_THREADS = int(os.environ.get("SHERPA_NUM_THREADS", "4"))

#---------------------Tesseract----------------
DEFAULT_OCR_LANG="deu"

#------------Waiter AI(The llm running on ANOTHER device)-----------
# Addrss of machine running our model
LLM_BASE_URL=os.environ.get("LLM_BASE_URL", "http://192.168.1.101:8000").rstrip("/")

# Which endpoint of that server to call: "/coffee(cafe waiter)"
LLM_CHAT_PATH=os.environ.get("LLM_CHAT_PATH", "/coffee")
LLM_TIMEOUT=int(os.environ.get("LLM_TIMEOUT", "90")) # seconds to wait for an answer
LLM_MAX_HISTORY=8  # how many earlier lines we send(small model forget long chats)
# The first thing the waiter says. Fixed text, so it appears instantly
WAITER_GREETING="Guten Tag! Willkommen in unserem Café. Was darf es sein?"

