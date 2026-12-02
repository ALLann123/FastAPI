#!/usr/bin/python3
from pydantic import BaseModel, Field
from typing import Literal


class TextRequest(BaseModel):
    # "..." means required. Empty or huge text is rejected
    text: str=Field(..., min_length=1, max_length=2000)

class TranslateResponse(BaseModel):
    german: str
    english: str

class OcrResponse(BaseModel):
    text: str

class TranscribeResponse(BaseModel):
    engine:str
    text:str

class ReadImageResponse(BaseModel):
    german: str
    english: str

class PracticeResponse(BaseModel):
    engine: str
    german: str
    english: str

#-----Restaurant conversation----------
class ChatMessage(BaseModel):
    """One earlier line of the conversation"""
    role:Literal["guest", "waiter"]
    text:str=Field(...,min_length=1, max_length=2000)

class ReplyRequest(BaseModel):
    message:str=Field(..., min_length=1, max_length=500)
    # The chat so far. React sends it
    history:list[ChatMessage]=Field(default_factory=list, max_length=40)

class Line(BaseModel):
    """One spoken line in both languages"""
    german:str
    english:str

class TurnResponse(BaseModel):
    #what the user said with its translation
    guest:Line
    # AI response with translation
    waiter:Line

