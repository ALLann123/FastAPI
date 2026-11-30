import sys

sys.stdout.reconfigure(encoding="utf-8")  # so emoji don't crash the Windows console

from openai import OpenAI

# One client. Point it at any OpenAI-compatible server (Ollama here).
client = OpenAI(base_url="http://192.168.1.102:11434/v1", api_key="ollama")
MODEL = "qwen:1.8b"


def chat(user_message: str) -> str:
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": "You are a helpful personal assistant."},
            {"role": "user", "content": user_message},
        ],
    )
    return response.choices[0].message.content or ""


if __name__ == "__main__":
    print(f"v0 assistant ({MODEL}) - ctrl+c to quit")
    try:
        while True:
            question = input("\nyou: ")
            print("\nassistant:", chat(question))
    except (EOFError, KeyboardInterrupt):
        print("\nbye!")

"""
Agent_Harness>python try_external_llm.py
v0 assistant (qwen:1.8b) - ctrl+c to quit

you: hey, what is AI in 1 sentence

assistant: Artificial Intelligence (AI) refers to computer systems or algorithms that can perform tasks that typically require human intelligence, such as perception, decision-making, language translation, and problem-solving.

you: What is an AI agent in 1 sentence

assistant: An AI agent is a software program designed to act as an artificial intelligence (AI) and handle the tasks of human beings.


***********************Termux Debug*********************
slot print_timing: id  0 | task 38 |    graphs reused =         60
slot      release: id  0 | task 38 | stop processing: n_tokens = 53, truncated = 0
srv  update_slots: all slots are idle
[GIN] 2026/11/28 - 05:58:19 | 200 |  4.484202539s |   192.168.1.106 | POST     "/v1/chat/completions"
"""