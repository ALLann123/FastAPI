#!/usr/bin/python3
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
import config
from schemas import OcrResponse
from services import ocr

router=APIRouter(tags=["OCR"])

@router.post("/ocr", response_model=OcrResponse)
def image_to_text(
    file:UploadFile=File(...),      #the uploaded file
    lang:str=Form(config.DEFAULT_OCR_LANG)  #optional form field
):
    if not(file.content_type or "").startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image")

    image_bytes=file.file.read()

    try:
        text=ocr.extract_text(image_bytes, lang=lang)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR Faile: {e}")

    return OcrResponse(text=text)

