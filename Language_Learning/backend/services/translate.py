#!/usr/bin/python3
import argostranslate.translate

# start empty; load_translator() fills it in
_translator=None

def load_translator()-> None:
    """Find the installed German and English packs and prepare a translator"""
    global _translator

    installed=argostranslate.translate.get_installed_languages()

    german = next((l for l in installed if l.code == "de"), None)
    english = next((l for l in installed if l.code == "en"), None)

    if german is None or english is None:
        raise RuntimeError("Install the German and ENglish Argos language translation")

    _translator=german.get_translation(english)

    # first translation is slow, so do a throwaway one now("warm up")
    _translator.translate("kekse")

def is_loaded()->bool:
    return _translator is not None

def translate_to_english(text:str)-> str:
    if _translator is None:
        raise RuntimeError("Translator is not loaded")

    if not text or not text.strip():
        return ""

    return _translator.translate(text)
