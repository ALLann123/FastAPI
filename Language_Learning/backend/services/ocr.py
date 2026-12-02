#!/usr/bin/python3
import cv2
import numpy as np
import pytesseract
import config


def extract_text(image_bytes: bytes, lang: str=config.DEFAULT_OCR_LANG)->str:
    # 1. Raw bytes--> numpy array --> OpenCV image
    array=np.frombuffer(image_bytes, dtype=np.uint8)

    image=cv2.imdecode(array, cv2.IMREAD_COLOR)

    if image is None: # bytes weren't a valid image
        raise ValueError("Could not read the image")

    # 2. Greyscale: colour only adds noise
    gray=cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # 3. Threshold: brighter than 150-> white, else black
    _, threshold=cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)

    # 4. Tesseract reads the cleaned image
    return pytesseract.image_to_string(threshold, lang=lang).strip()
