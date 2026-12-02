#!/usr/bin/python3
import re
import requests
from urllib3.exceptions import ReadTimeoutError  # installed together with requests

import config

#---------Errors-----------
# Each error carries the HTTP status code the router should answer with
# so the router needs no if/else to decide
class LlmError(Exception):
    """The waiter AI failed. Base class for the errors below"""
    status_code=502  # bad gateway: the other server gave a bad answer

class LlmUnavailable(LlmError):
    status_code=503  # cannot connect at all

# -------Health------------
class LlmTimeout(LlmError):
    status_code=504 #connected, but the answer took too long


#---------------Health-----------------
def is_reachable()->bool:
    """Quick check used by GET /health. Short timeout so /health stays fast"""
    try:
        # Your LLM server has GET "/" home endpoint, perfect for a ping
        requests.get(f"{config.LLM_BASE_URL}/", timeout=1.5).raise_for_status()
        return True

    except requests.RequestException:
        return False


# -----------Building the prompt----------------
def _one_line(text: str)-> str:
    """Collapse newlines and extra spaces, so the user cannot break our format"""
    return " ".join(text.split())

def build_message(history: list[dict], message:str)-> str:
    """Turn the conversation so far into ONE string for the LLM server.

    Your LLM server only accepts a single `message`, and it forgets everything
    between requests. It wraps what we send like this:

        <SYSTEM PROMPT>

        Gast: {message}
        Kellner:

    So we send the whole chat as text. The server already writes the first
    "Gast:" itself, so OUR text must start with the guest's first words
    WITHOUT a label, and every later line gets its own label:

        Ich moechte einen Kaffee          <- becomes "Gast: Ich moechte..."
        Kellner: Gerne! Sonst noch etwas?
        Gast: Ja, ein Brot bitte          <- the newest line
    """
    #Keep only the most recent lines, then add the new guest line at the end
    turns = [(t["role"], _one_line(t["text"])) for t in history[-config.LLM_MAX_HISTORY:]]
    turns.append(("guest", _one_line(message)))

    # The text must start with a guest line(see above), so drop leading waiter lines
    while turns[0][0] != "guest":
        turns.pop(0)

    lines=[]
    for index, (role, text) in enumerate(turns):
        if index==0:
            lines.append(text) #no label: the server adds "Gast:" in front
        else:
            label = "Gast" if role == "guest" else "Kellner"
            lines.append(f"{label}:{text}")
    return "/n".join(lines)


#--------------Cleaning the answer---------------------
def clean_reply(raw:str)->str:
    """
    Small models sometimes add 'Kellner:' or invent the guests next line
    Keep only the waiters own words
    """
    text = raw.strip()
    text = re.sub(r"^\s*Kellner\s*:\s*", "", text)           # leading "Kellner:"
    text = re.split(r"\n\s*(?:Gast|Kellner)\s*:", text)[0]    # cut invented extra turns
    return text.strip()


# -------------Asking the waiter-----------------------
def ask_waiter(history: list[dict], message:str)-> str:
    """Send the guest's message(plus history) and return the waiter's answer"""
    url=f"{config.LLM_BASE_URL}{config.LLM_CHAT_PATH}"
    try:
        response=requests.get(
            url,
            params={"message":build_message(history, message)},
            # (seconds to connect, seconds to wait for data)
            timeout=(5, config.LLM_TIMEOUT),
        )
        response.raise_for_status()

    except requests.exceptions.ConnectionError as e:
        if e.args and isinstance(e.args[0], ReadTimeoutError):
            raise LlmTimeout("The waiter AI took long to answer")
        raise LlmUnavailable(f"Cannot reach the waiter AI at{config.LLM_BASE_URL}")

    except requests.exceptions.Timeout:
        raise LlmTimeout("The waiter AI took too long to answer")
    except requests.exceptions.HTTPError as e:
        raise LlmError(f"The waiter AI returned an error {e}")
    except requests.exceptions.RequestException as e:
        raise LlmError(f"Request to the waiter AI failed: {e}")

    # The server sends text/plain WITHOUT a charset, and `requests` would then
    # guess Latin-1 and garble letters like ü and ß. We know it is UTF-8.
    reply = clean_reply(response.content.decode("utf-8", errors="replace"))
    if not reply:
        raise LlmError("The waiter AI sent an empty answer")
    return reply