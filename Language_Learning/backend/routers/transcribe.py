#!/usr/bin/python3
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from schemas import TranscribeResponse
from services import transcribe

router=APIRouter(tags=["Speech to text"])


@router.post("/transcribe", response_model=TranscribeResponse)
def audio_to_text(
    file:UploadFile=File(...),
    engine:str=Form(transcribe.DEFAULT_ENGINE), # vosk unless we want to change
):
    audio_bytes=file.file.read()

    try:
        text=transcribe.transcribe(audio_bytes, engine=engine)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Transcription fialed:{e}")

    return TranscribeResponse(engine=engine, text=text)