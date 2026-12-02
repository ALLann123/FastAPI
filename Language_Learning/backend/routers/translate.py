#!/usr/bin/python3
from fastapi import APIRouter, HTTPException
from schemas import TextRequest, TranslateResponse
from services import translate


router=APIRouter(tags=["Translation"])

@router.post("/translate", response_model=TranslateResponse)
def translate_text(request: TextRequest):
    try:
        english=translate.translate_to_english(request.text)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    return TranslateResponse(german=request.text, english=english)
