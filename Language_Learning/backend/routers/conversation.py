#!/usr/bin/python3
from fastapi import APIRouter, HTTPException

import config
from schemas import Line, ReplyRequest, TurnResponse
from services import llm, translate

router=APIRouter(prefix="/conversation", tags=["Restaurant conversation"])


def to_english(text: str)->str:
    """Translate, turning a missing model into a clean HTTP error"""
    try:
        return translate.translate_to_english(text)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

@router.post("/start", response_model=Line)
def start_conversation():
    """The waiter's opening line(fixed text, so no LLM call is needed)"""
    german=config.WAITER_GREETING
    return Line(german=german, english=to_english(german))

@router.post("/reply", response_model=TurnResponse)
def reply(request:ReplyRequest):
    """The guest says something; the waiter answers"""
    # Pydantic models-> plain dicts, whis what the service expects
    history=[m.model_dump() for m in request.history]

    # 1. Ask the LLM first: it is the slow part and if it fails we stop early
    try:
        waiter_german=llm.ask_waiter(history, request.message)

    except llm.LlmError as e:
        # Every LlmError knows its own status code(503, 504, 502)
        raise HTTPException(status_code=e.status_code, detail=str(e))

    # 2. Translate both sides so the learner can check what was said
    return TurnResponse(
        guest=Line(german=request.message, english=to_english(request.message)),
        waiter=Line(german=waiter_german, english=to_english(waiter_german)),
    )
