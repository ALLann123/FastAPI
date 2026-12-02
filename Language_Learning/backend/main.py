#!/usr/bin/python3
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from contextlib import asynccontextmanager

from routers import conversation,translate, tts, ocr, transcribe, pipelines
from services import translate as translate_service
from services import tts as tts_service
from services import transcribe_sherpa, transcribe_vosk
from services import llm as llm_service

def try_load(name: str, loader)-> None:
    """Load model; on failure warn but keep server alive"""
    try:
        print(f"Loading {name}....")
        loader()
        print(f"{name} ready")
    except Exception as e:
        print(f"WARNING: {name} not available: {e}")

# Code before `yield` runs at startup, code after it at shutdown
@asynccontextmanager
async def lifespan(app:FastAPI):
    try_load("Piper Voice", tts_service.load_voice)
    try_load("Argos translator", translate_service.load_translator)
    try_load("Vosk Model", transcribe_vosk.load_model)
    try_load("Sherpa-onnx model", transcribe_sherpa.load_model)
    yield

# the app object is the whole api
app=FastAPI(title="German Learning API", lifespan=lifespan)

# CORS:
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# plug our router
app.include_router(translate.router)
app.include_router(tts.router)
app.include_router(ocr.router)
app.include_router(transcribe.router)
app.include_router(pipelines.router)
app.include_router(conversation.router)

# @app.get("/health") means: "when someone sends GET /heath, run this function"
@app.get("/health")
def health():
    # Python dicts become JSONN automatically
    return {
        "translate":translate_service.is_loaded(),
        "tts":tts_service.is_loaded(),
        "vosk":transcribe_vosk.is_loaded(),
        "sherpa":transcribe_sherpa.is_loaded(),
        "llm":llm_service.is_reachable(),
    }

# start our server
if __name__=="__main__":
    #start our server
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)

