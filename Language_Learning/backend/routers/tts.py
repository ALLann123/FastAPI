#!/usr/bin/python3
from fastapi import APIRouter, HTTPException, Response
from schemas import TextRequest
from services import tts


router=APIRouter(tags=["Text to Speech"])


@router.post("/tts", response_class=Response)
def text_to_speech(request: TextRequest):
    try:
        wav_bytes=tts.synthesize_wav(request.text)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    
    return Response(content=wav_bytes, media_type="audio/wav")
