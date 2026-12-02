#!/usr/bin/python3
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

import config
from schemas import PracticeResponse, ReadImageResponse
from services import ocr, transcribe, translate

# puts /pipeline in front of every route in this file
router=APIRouter(prefix="/pipeline", tags=["Combined features"])

@router.post("/read-image", response_model=ReadImageResponse)
def read_image(
    file: UploadFile=File(...),
    lang:str=Form(config.DEFAULT_OCR_LANG),
):
    """Photo of German text-> OCR--> English translation"""
    try:
        german=ocr.extract_text(file.file.read(), lang=lang)
        english=translate.translate_to_english(german)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    return ReadImageResponse(german=german, english=english)

@router.post("/practice", response_model=PracticeResponse)
def practice(
    file:UploadFile=File(...),
    engine:str=Form(transcribe.DEFAULT_ENGINE)
):
    """Spoken German--> transcript--> English translation"""
    try:
        german=transcribe.transcribe(file.file.read(), engine=engine)
        english=translate.translate_to_english(german)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Transcription failed: {e}")

    return PracticeResponse(engine=engine, german=german, english=english)
